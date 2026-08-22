/**
 * Recruiter Controller — Evidence Architecture (P0-1 Migration)
 *
 * All recruiter data is now derived from:
 *   Organization → Job → Application → User → Claim → Evidence → VerificationNode
 *
 * The legacy Candidate model is no longer the source of truth for recruiter workflows.
 *
 * SECURITY:
 *   - All routes require authentication + recruiter/placement_officer userType
 *   - All queries are scoped to the recruiter's organization
 *   - No cross-org data leakage
 *   - No fallback/demo data
 */

const Application = require('../models/Application');
const Job = require('../models/Job');
const Organization = require('../models/Organization');
const User = require('../models/User');
const Claim = require('../models/Claim');
const Evidence = require('../models/Evidence');
const VerificationNode = require('../models/VerificationNode');
const { ApiError } = require('../middlewares/errorHandler');
const { callLLM } = require('../utils/llmClient');

/**
 * SECURITY: Get the authenticated recruiter's organization.
 * Throws 403 if not associated with any organization.
 */
const getRecruiterOrg = async (userId) => {
    const org = await Organization.findOne({ recruiters: userId });
    if (!org) {
        throw new ApiError(403, 'You are not associated with any organization. Please contact your administrator.');
    }
    return org;
};

/**
 * Get all candidates (applicants) for the recruiter's organization.
 * Returns real Users who applied to org's jobs, with evidence-backed scores.
 *
 * GET /api/v1/recruiter/candidates
 */
const getCandidates = async (req, res, next) => {
    try {
        const org = await getRecruiterOrg(req.user._id);
        const { search, status } = req.query;

        const filter = { organization: org._id };
        if (status) {
            filter.status = status.toUpperCase();
        }

        let applications = await Application.find(filter)
            .populate('candidate', 'name email currentRole targetRole')
            .populate('job', 'title')
            .sort({ updatedAt: -1 })
            .lean();

        // Client-side search filter (name/email/role)
        if (search) {
            const q = search.toLowerCase();
            applications = applications.filter(app => {
                const c = app.candidate;
                if (!c) return false;
                return (
                    c.name?.toLowerCase().includes(q) ||
                    c.email?.toLowerCase().includes(q) ||
                    c.currentRole?.toLowerCase().includes(q) ||
                    app.job?.title?.toLowerCase().includes(q)
                );
            });
        }

        // Build candidate view from applications
        const candidateMap = new Map();

        for (const app of applications) {
            if (!app.candidate) continue;
            const candidateId = app.candidate._id.toString();

            if (!candidateMap.has(candidateId)) {
                candidateMap.set(candidateId, {
                    _id: candidateId,
                    name: app.candidate.name,
                    email: app.candidate.email,
                    role: app.candidate.currentRole || app.candidate.targetRole || '',
                    status: app.status,
                    evidenceScore: app.currentMatchSnapshot?.overallMatch || 0,
                    hiringReadiness: app.currentMatchSnapshot?.evidenceCoverage || 0,
                    applications: [],
                });
            }

            candidateMap.get(candidateId).applications.push({
                _id: app._id,
                jobTitle: app.job?.title || 'Unknown',
                status: app.status,
                matchScore: app.currentMatchSnapshot?.overallMatch || 0,
                appliedAt: app.appliedAt,
            });
        }

        const candidates = Array.from(candidateMap.values());

        res.status(200).json({
            success: true,
            data: { candidates },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get candidate detail by User ID (for recruiter view).
 * Only accessible if candidate has applied to this org's jobs.
 *
 * GET /api/v1/recruiter/candidates/:id
 */
const getCandidateById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const org = await getRecruiterOrg(req.user._id);

        // SECURITY: Verify candidate applied to this org
        const applications = await Application.find({
            candidate: id,
            organization: org._id,
        })
            .populate('job', 'title requirements status')
            .sort({ appliedAt: -1 })
            .lean();

        if (applications.length === 0) {
            throw new ApiError(404, 'Candidate not found in your organization\'s applications');
        }

        // Get candidate user info
        const user = await User.findById(id).select('name email currentRole targetRole experienceYears').lean();
        if (!user) {
            throw new ApiError(404, 'Candidate user not found');
        }

        // Get claims
        const claims = await Claim.find({ candidate: id }).lean();

        // Get verification nodes
        const verificationNodes = await VerificationNode.find({ candidate: id })
            .populate('claim', 'value type status')
            .lean();

        // Get evidence
        const evidence = await Evidence.find({ candidate: id })
            .select('claim sourceMechanism evidenceScore confidenceContribution createdAt structuredEvaluation.supported_claims structuredEvaluation.evaluationMethod evaluatorMetadata.evaluatedAt')
            .sort({ createdAt: -1 })
            .lean();

        // Build skills from claims + verification nodes
        const skills = claims.map(claim => {
            const node = verificationNodes.find(n => n.claim?._id?.toString() === claim._id.toString());
            return {
                name: claim.value,
                type: claim.type,
                status: node?.verificationStatus || (claim.status === 'verified' ? 'VERIFIED' : claim.status === 'refuted' ? 'CONTRADICTED' : 'CLAIMED'),
                confidence: node?.confidenceScore ? Math.round(node.confidenceScore * 100) : 0,
                source: claim.source,
            };
        });

        // Build hiring dimensions from the latest application match
        const latestApp = applications[0];
        const matchRequirements = latestApp?.currentMatchSnapshot?.requirements || [];

        const candidate = {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.currentRole || user.targetRole || '',
            experience: user.experienceYears ? `${user.experienceYears} years` : '',
            status: latestApp.status,
            evidenceScore: latestApp.currentMatchSnapshot?.overallMatch || 0,
            hiringReadiness: latestApp.currentMatchSnapshot?.evidenceCoverage || 0,
            summary: `${user.name} applied for ${latestApp.job?.title || 'a position'}. ${claims.length} claims extracted, ${verificationNodes.filter(n => n.verificationStatus === 'VERIFIED').length} verified.`,
            skills,
            applications,
            matchRequirements,
            verificationNodes: verificationNodes.map(n => ({
                claimValue: n.claim?.value,
                claimType: n.claim?.type,
                status: n.verificationStatus,
                confidence: n.confidenceScore,
            })),
            evidence: evidence.slice(0, 10),
            timeline: latestApp.timeline || [],
        };

        res.status(200).json({
            success: true,
            data: { candidate },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get Workspace pipeline (Kanban view of applications by status).
 *
 * GET /api/v1/recruiter/workspace
 */
const getWorkspacePipeline = async (req, res, next) => {
    try {
        const org = await getRecruiterOrg(req.user._id);

        const applications = await Application.find({ organization: org._id })
            .populate('candidate', 'name email currentRole')
            .populate('job', 'title')
            .sort({ updatedAt: -1 })
            .lean();

        const columns = [
            { title: 'Applied', color: 'border-evidence-collected', candidates: [] },
            { title: 'Screening', color: 'border-evidence-review', candidates: [] },
            { title: 'Interview', color: 'border-primary', candidates: [] },
            { title: 'Offer', color: 'border-evidence-verified', candidates: [] },
        ];

        const statusMap = {
            'APPLIED': 'Applied',
            'SCREENING': 'Screening',
            'ASSESSMENT': 'Screening',
            'INTERVIEW': 'Interview',
            'SHORTLISTED': 'Interview',
            'OFFER': 'Offer',
            'HIRED': 'Offer',
        };

        for (const app of applications) {
            if (!app.candidate) continue;
            const colTitle = statusMap[app.status];
            if (!colTitle) continue;

            const col = columns.find(c => c.title === colTitle);
            if (col) {
                col.candidates.push({
                    id: app.candidate._id.toString(),
                    applicationId: app._id.toString(),
                    name: app.candidate.name,
                    role: app.job?.title || app.candidate.currentRole || '',
                    evidence: app.currentMatchSnapshot?.overallMatch || 0,
                    status: app.status,
                });
            }
        }

        // Recent timeline events across all applications
        const recentNotes = [];
        for (const app of applications.slice(0, 20)) {
            if (!app.timeline) continue;
            for (const event of app.timeline.slice(-2)) {
                recentNotes.push({
                    candidateId: app.candidate?._id?.toString(),
                    candidate: app.candidate?.name || 'Unknown',
                    note: event.summary || event.eventType,
                    time: event.timestamp ? new Date(event.timestamp).toLocaleDateString() : 'Recent',
                    author: 'System',
                });
            }
        }

        recentNotes.sort((a, b) => new Date(b.time) - new Date(a.time));

        res.status(200).json({
            success: true,
            data: {
                pipeline: columns,
                recentNotes: recentNotes.slice(0, 5),
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get placement statistics derived from real Application data.
 *
 * GET /api/v1/recruiter/placement
 */
const getPlacementStats = async (req, res, next) => {
    try {
        const org = await getRecruiterOrg(req.user._id);

        const applications = await Application.find({ organization: org._id }).lean();
        const jobs = await Job.find({ organization: org._id }).lean();

        const totalApplications = applications.length;
        const hired = applications.filter(a => a.status === 'HIRED').length;
        const offered = applications.filter(a => a.status === 'OFFER' || a.status === 'HIRED').length;

        res.status(200).json({
            success: true,
            data: {
                batchStats: [
                    {
                        batch: 'Current',
                        total: totalApplications,
                        placed: hired,
                        rate: totalApplications > 0 ? Math.round((hired / totalApplications) * 100) : 0,
                    }
                ],
                topEmployers: [],
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get hiring analytics derived from real Application data.
 *
 * GET /api/v1/recruiter/analytics
 */
const getHiringAnalytics = async (req, res, next) => {
    try {
        const org = await getRecruiterOrg(req.user._id);

        const applications = await Application.find({ organization: org._id }).lean();
        const jobs = await Job.find({ organization: org._id }).lean();

        const totalApps = applications.length;
        const screening = applications.filter(a => a.status === 'SCREENING' || a.status === 'ASSESSMENT').length;
        const interviewing = applications.filter(a => a.status === 'INTERVIEW' || a.status === 'SHORTLISTED').length;
        const offered = applications.filter(a => a.status === 'OFFER').length;
        const hired = applications.filter(a => a.status === 'HIRED').length;
        const rejected = applications.filter(a => a.status === 'REJECTED').length;

        const metrics = [
            { label: 'Total Applications', value: String(totalApps), change: '', positive: true },
            { label: 'Open Positions', value: String(jobs.filter(j => j.status === 'PUBLISHED').length), change: '', positive: true },
            { label: 'Hired', value: String(hired), change: '', positive: true },
            { label: 'Conversion Rate', value: totalApps > 0 ? `${Math.round((hired / totalApps) * 100)}%` : '0%', change: '', positive: hired > 0 },
        ];

        const funnelData = [
            { stage: 'Applied', count: totalApps, percentage: 100 },
            { stage: 'Screening', count: screening, percentage: totalApps > 0 ? Math.round((screening / totalApps) * 100) : 0 },
            { stage: 'Interview', count: interviewing, percentage: totalApps > 0 ? Math.round((interviewing / totalApps) * 100) : 0 },
            { stage: 'Offer', count: offered, percentage: totalApps > 0 ? Math.round((offered / totalApps) * 100) : 0 },
            { stage: 'Hired', count: hired, percentage: totalApps > 0 ? Math.round((hired / totalApps) * 100) : 0 },
        ];

        res.status(200).json({
            success: true,
            data: {
                metrics,
                funnelData,
                skillTrends: [],
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get evidence summary across all candidates in the org's pipeline.
 *
 * GET /api/v1/recruiter/evidence
 */
const getEvidenceSummary = async (req, res, next) => {
    try {
        const org = await getRecruiterOrg(req.user._id);

        // Get unique candidates who applied to this org
        const applications = await Application.find({ organization: org._id })
            .populate('candidate', 'name')
            .lean();

        const candidateIds = [...new Set(applications.map(a => a.candidate?._id?.toString()).filter(Boolean))];

        // For each candidate, check evidence coverage
        const coverage = [];
        for (const candidateId of candidateIds.slice(0, 10)) {
            const app = applications.find(a => a.candidate?._id?.toString() === candidateId);
            const claims = await Claim.countDocuments({ candidate: candidateId });
            const verifiedNodes = await VerificationNode.countDocuments({ candidate: candidateId, verificationStatus: 'VERIFIED' });
            const totalNodes = await VerificationNode.countDocuments({ candidate: candidateId });
            const evidenceCount = await Evidence.countDocuments({ candidate: candidateId });

            coverage.push({
                candidateId,
                candidate: app?.candidate?.name || 'Unknown',
                totalClaims: claims,
                verifiedClaims: verifiedNodes,
                totalEvidence: evidenceCount,
                overallVerification: totalNodes > 0 ? Math.round((verifiedNodes / totalNodes) * 100) : 0,
                resume: claims > 0,
                github: false,
                interview: evidenceCount > 0,
                assessment: false,
                linkedin: false,
                overall: app?.currentMatchSnapshot?.overallMatch || 0,
            });
        }

        res.status(200).json({
            success: true,
            data: {
                sources: [],
                coverage,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Recruiter AI Copilot — uses real Application/Evidence context.
 *
 * POST /api/v1/recruiter/copilot
 */
const queryCopilot = async (req, res, next) => {
    try {
        const org = await getRecruiterOrg(req.user._id);
        const { message } = req.body;

        if (!message) {
            throw new ApiError(400, 'Message query is required');
        }

        // Get real application data for context
        const applications = await Application.find({ organization: org._id })
            .populate('candidate', 'name email currentRole')
            .populate('job', 'title requirements')
            .sort({ updatedAt: -1 })
            .limit(20)
            .lean();

        const contextSummary = applications.map(app => {
            const matchScore = app.currentMatchSnapshot?.overallMatch || 0;
            const requirements = app.currentMatchSnapshot?.requirements || [];
            const verified = requirements.filter(r => r.status === 'VERIFIED').length;
            const total = requirements.length;
            return `- **${app.candidate?.name || 'Unknown'}** applied for ${app.job?.title || 'unknown role'} (Status: ${app.status}, Match: ${matchScore}%, ${verified}/${total} skills verified)`;
        }).join('\n');

        const systemPrompt = `You are the Recruiter AI Copilot for Confido AI.
You assist recruiters in evaluating their organization's candidate pipeline.
You have access to the following real application data:

${contextSummary || 'No applications in pipeline yet.'}

Organization: ${org.name}

Be professional, concise, and helpful.
Only reference data from the application list above.
If asked about candidates not in the list, say you don't have data on them.
Do not fabricate scores or information.`;

        let reply = await callLLM(systemPrompt, message);

        if (!reply) {
            if (applications.length === 0) {
                reply = 'Your pipeline is empty. Post jobs and wait for student applications to start using the AI Copilot for insights.';
            } else {
                reply = `You have ${applications.length} application(s) in your pipeline. I couldn't process your query right now — the AI service is temporarily unavailable. Please try again.`;
            }
        }

        res.status(200).json({
            success: true,
            data: { reply },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Add recruiter note to an application.
 *
 * POST /api/v1/recruiter/candidates/:id/notes
 */
const addCandidateNote = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { text } = req.body;
        const org = await getRecruiterOrg(req.user._id);

        if (!text) {
            throw new ApiError(400, 'Note text is required');
        }

        // Find the most recent application for this candidate in this org
        const application = await Application.findOne({
            candidate: id,
            organization: org._id,
        }).sort({ appliedAt: -1 });

        if (!application) {
            throw new ApiError(404, 'Candidate not found in your organization\'s applications');
        }

        // Append note to recruiterNotes
        const existingNotes = application.recruiterNotes || '';
        const timestamp = new Date().toISOString();
        const noteEntry = `[${timestamp}] ${req.user.name || 'Recruiter'}: ${text}`;
        application.recruiterNotes = existingNotes ? `${existingNotes}\n${noteEntry}` : noteEntry;

        // Log timeline event
        application.timeline.push({
            eventType: 'STATUS_CHANGED',
            actor: req.user._id,
            summary: `Note added: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`,
            metadata: { noteText: text },
            timestamp: new Date(),
        });

        await application.save();

        res.status(200).json({
            success: true,
            message: 'Note added successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create candidate — DEPRECATED.
 * In the new architecture, candidates enter via Application (student applies to job).
 * This endpoint is kept for backwards compatibility but returns a clear error.
 */
const createCandidate = async (req, res, next) => {
    try {
        throw new ApiError(400, 'Manual candidate creation is deprecated. Candidates enter the pipeline by applying to your published jobs.');
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCandidates,
    getCandidateById,
    createCandidate,
    addCandidateNote,
    getWorkspacePipeline,
    getPlacementStats,
    getHiringAnalytics,
    getEvidenceSummary,
    queryCopilot,
};
