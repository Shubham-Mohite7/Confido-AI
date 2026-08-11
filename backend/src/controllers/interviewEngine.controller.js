/**
 * Interview Engine Controller — Sprint 3
 *
 * Provides AI Interview Intelligence Engine endpoints:
 *   POST   /api/v1/interview/engine/start       — Start a categorized interview
 *   GET    /api/v1/interview/engine/:id         — Get live session state
 *   POST   /api/v1/interview/engine/:id/next    — Get next AI-generated question
 *   POST   /api/v1/interview/engine/:id/answer  — Submit & evaluate answer (multi-dim)
 *   POST   /api/v1/interview/engine/:id/complete — Complete & run feedback pipeline
 *   GET    /api/v1/interview/engine/:id/report  — Full interview report
 *   GET    /api/v1/interview/engine/history     — User's interview history
 *   POST   /api/v1/interview/engine/transcribe  — Process voice transcript
 *
 * Existing POST /api/v1/interview/start (classic) is untouched.
 */

const Interview = require('../models/Interview');
const Resume = require('../models/Resume');
const PlacementReadiness = require('../models/PlacementReadiness');
const { generateNextQuestion } = require('../services/questionGenerator');
const { evaluateAnswer } = require('../services/answerEvaluator');
const { runFeedbackPipeline } = require('../services/feedbackService');
const { processWebSpeechTranscript, validateVoiceAnswer, isWhisperAvailable } = require('../services/speechService');
const { ApiError } = require('../middlewares/errorHandler');

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_TOTAL_QUESTIONS = 7;

const INTERVIEW_CATEGORIES = [
    'hr', 'technical', 'project_discussion', 'system_design', 'coding_explanation', 'behavioral',
];

// How many low-score answers trigger a follow-up (score below this)
const FOLLOW_UP_THRESHOLD = 55;

// ─── Response formatter ───────────────────────────────────────────────────────

const formatSession = (interview) => ({
    _id: interview._id,
    jobRole: interview.jobRole,
    interviewCategory: interview.interviewCategory,
    difficulty: interview.difficulty,
    status: interview.status,
    totalQuestions: interview.totalQuestions,
    answeredCount: interview.answers?.length || 0,
    currentQuestionIndex: interview.currentQuestionIndex,
    progress: interview.totalQuestions > 0
        ? Math.round(((interview.answers?.length || 0) / interview.totalQuestions) * 100)
        : 0,
    startedAt: interview.startedAt || interview.createdAt,
    completedAt: interview.completedAt || null,
    durationSeconds: interview.durationSeconds || 0,
    overallScore: interview.summary?.overallScore ?? null,
    readinessLevel: interview.summary?.readinessLevel ?? null,
});

// ─── START ENGINE INTERVIEW ───────────────────────────────────────────────────

/**
 * Start a new AI-powered interview session
 * POST /api/v1/interview/engine/start
 * Body: { jobRole, interviewCategory?, difficulty?, jobDescription?, resumeId? }
 */
const engineStart = async (req, res, next) => {
    try {
        const {
            jobRole,
            interviewCategory = 'technical',
            difficulty = 'intermediate',
            jobDescription = '',
            resumeId,
        } = req.body;

        if (!jobRole) throw new ApiError(400, 'jobRole is required');
        if (!INTERVIEW_CATEGORIES.includes(interviewCategory)) {
            throw new ApiError(400, `Invalid interviewCategory. Must be one of: ${INTERVIEW_CATEGORIES.join(', ')}`);
        }

        // Load resume for project-aware question generation
        let candidateProjects = [];
        let candidateSkills = [];
        let resumeDoc = null;

        if (resumeId) {
            resumeDoc = await Resume.findOne({ _id: resumeId, user: req.user._id });
        } else {
            resumeDoc = await Resume.findOne({ user: req.user._id }).sort({ createdAt: -1 });
        }

        // If the user has a PlacementReadiness doc, extract parsed resume data
        const placement = await PlacementReadiness.findOne({ user: req.user._id }).sort({ createdAt: -1 });
        if (placement?.parsedResume) {
            candidateProjects = placement.parsedResume.projects || [];
            candidateSkills = placement.parsedResume.skills || [];
        }

        // Generate the first question immediately (eager — no extra round-trip needed)
        const firstQuestion = await generateNextQuestion({
            jobRole,
            interviewCategory,
            previousScores: [],
            candidateProjects,
            candidateSkills,
            answeredQuestions: [],
            jobDescription,
        });

        const interview = await Interview.create({
            user: req.user._id,
            resume: resumeDoc?._id || null,
            jobRole,
            interviewCategory,
            difficulty,
            jobDescription,
            interviewType: 'classic',
            status: 'in_progress',
            totalQuestions: DEFAULT_TOTAL_QUESTIONS,
            currentQuestionIndex: 0,
            candidateProjects,
            extractedSkills: candidateSkills,
            questions: [firstQuestion],
        });

        res.status(201).json({
            success: true,
            message: 'Interview session started',
            data: {
                session: formatSession(interview),
                currentQuestion: {
                    ...firstQuestion,
                    number: 1,
                    total: DEFAULT_TOTAL_QUESTIONS,
                },
                voiceEnabled: true,
                whisperAvailable: isWhisperAvailable(),
            },
        });
    } catch (err) {
        next(err);
    }
};

// ─── GET SESSION STATE ────────────────────────────────────────────────────────

/**
 * GET /api/v1/interview/engine/:id
 */
const engineGetSession = async (req, res, next) => {
    try {
        const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
        if (!interview) throw new ApiError(404, 'Interview session not found');

        // Build current question (the next unanswered one)
        const answeredIds = interview.answers.map(a => a.questionId);
        const currentQ = interview.questions.find(q => !answeredIds.includes(q.id)) || null;

        res.json({
            success: true,
            data: {
                session: formatSession(interview),
                currentQuestion: currentQ ? {
                    ...currentQ,
                    number: (interview.answers?.length || 0) + 1,
                    total: interview.totalQuestions,
                } : null,
            },
        });
    } catch (err) {
        next(err);
    }
};

// ─── GET NEXT QUESTION ────────────────────────────────────────────────────────

/**
 * Get the next AI-generated question (called after submitting an answer)
 * POST /api/v1/interview/engine/:id/next
 */
const engineNextQuestion = async (req, res, next) => {
    try {
        const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
        if (!interview) throw new ApiError(404, 'Interview session not found');
        if (interview.status === 'completed') throw new ApiError(400, 'Interview is already completed');

        const answeredCount = interview.answers.length;

        // Check if we've hit the total
        if (answeredCount >= interview.totalQuestions) {
            return res.json({
                success: true,
                data: { question: null, sessionComplete: true },
            });
        }

        // Determine if last answer scored poorly → ask follow-up
        const lastAnswer = interview.answers[answeredCount - 1] || null;
        const previousScores = interview.answers.map(a => a.scores?.overall ?? a.score ?? 0);
        const shouldFollowUp = lastAnswer && (lastAnswer.scores?.overall ?? lastAnswer.score ?? 100) < FOLLOW_UP_THRESHOLD;

        const nextQ = await generateNextQuestion({
            jobRole: interview.jobRole,
            interviewCategory: interview.interviewCategory,
            previousScores,
            candidateProjects: interview.candidateProjects || [],
            candidateSkills: interview.extractedSkills || [],
            answeredQuestions: interview.answers.map(a => ({ questionText: a.questionText, resumeContext: null })),
            lastAnswer: shouldFollowUp ? { questionText: lastAnswer.questionText, answerText: lastAnswer.answerText } : null,
            shouldFollowUp,
            jobDescription: interview.jobDescription,
        });

        // Append question to session
        interview.questions.push(nextQ);
        await interview.save();

        res.json({
            success: true,
            data: {
                question: {
                    ...nextQ,
                    number: answeredCount + 1,
                    total: interview.totalQuestions,
                    isFollowUp: nextQ.isFollowUp || false,
                },
                sessionComplete: false,
            },
        });
    } catch (err) {
        next(err);
    }
};

// ─── SUBMIT ANSWER (multi-dimensional evaluation) ─────────────────────────────

/**
 * POST /api/v1/interview/engine/:id/answer
 * Body: { questionId, answerText }
 */
const engineSubmitAnswer = async (req, res, next) => {
    try {
        const { questionId, answerText } = req.body;

        if (!questionId || !answerText) throw new ApiError(400, 'questionId and answerText are required');
        if (answerText.trim().length < 15) throw new ApiError(400, 'Answer too short. Please elaborate.');

        const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
        if (!interview) throw new ApiError(404, 'Interview session not found');
        if (interview.status === 'completed') throw new ApiError(400, 'Interview is already completed');

        // Ensure question exists
        const question = interview.questions.find(q => q.id === questionId);
        if (!question) throw new ApiError(404, 'Question not found in this session');

        // Prevent double-answering
        if (interview.answers.find(a => a.questionId === questionId)) {
            throw new ApiError(400, 'This question has already been answered');
        }

        // Run multi-dimensional evaluation
        const evaluation = await evaluateAnswer({
            questionText: question.questionText,
            answerText: answerText.trim(),
            category: question.category || interview.interviewCategory,
            expectedConcepts: question.expectedConcepts || question.expectedKeywords || [],
            jobRole: interview.jobRole,
            jobDescription: interview.jobDescription,
        });

        // Save answer with full evaluation
        interview.answers.push({
            questionId,
            questionText: question.questionText,
            category: question.category || interview.interviewCategory,
            answerText: answerText.trim(),
            isFollowUp: question.isFollowUp || false,
            scores: evaluation.scores,
            score: evaluation.scores.overall,             // backward compat
            feedback: evaluation.feedback,
            strengths: evaluation.strengths,
            improvements: evaluation.improvements,
            keywordsFound: evaluation.keywordsFound,
            keywordsMissed: evaluation.keywordsMissed,
            evidence: evaluation.evidence,
            fillerWordCount: evaluation.fillerWordCount,
            wordCount: evaluation.wordCount,
        });

        interview.currentQuestionIndex = interview.answers.length;
        await interview.save();

        const answeredCount = interview.answers.length;
        const sessionComplete = answeredCount >= interview.totalQuestions;

        res.json({
            success: true,
            message: 'Answer evaluated',
            data: {
                evaluation: {
                    scores: evaluation.scores,
                    feedback: evaluation.feedback,
                    strengths: evaluation.strengths,
                    improvements: evaluation.improvements,
                    evidence: evaluation.evidence,
                    keywordsFound: evaluation.keywordsFound,
                    keywordsMissed: evaluation.keywordsMissed,
                },
                session: formatSession(interview),
                sessionComplete,
                answeredCount,
                remainingCount: Math.max(0, interview.totalQuestions - answeredCount),
            },
        });
    } catch (err) {
        next(err);
    }
};

// ─── COMPLETE INTERVIEW ───────────────────────────────────────────────────────

/**
 * POST /api/v1/interview/engine/:id/complete
 */
const engineComplete = async (req, res, next) => {
    try {
        const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
        if (!interview) throw new ApiError(404, 'Interview session not found');
        if (interview.status === 'completed') throw new ApiError(400, 'Interview is already completed');
        if (interview.answers.length === 0) throw new ApiError(400, 'No answers to evaluate. Answer at least one question first.');

        // Calculate session duration
        const startedAt = interview.startedAt || interview.createdAt;
        const durationSeconds = Math.round((Date.now() - new Date(startedAt).getTime()) / 1000);

        // Run full feedback pipeline
        const { summary, readinessImpact } = await runFeedbackPipeline({
            interviewDoc: interview,
            answers: interview.answers,
            userId: req.user._id,
        });

        // Save final state
        interview.status = 'completed';
        interview.completedAt = new Date();
        interview.durationSeconds = durationSeconds;
        interview.summary = summary;
        interview.readinessImpact = readinessImpact;
        await interview.save();

        res.json({
            success: true,
            message: 'Interview completed and analyzed',
            data: {
                session: formatSession(interview),
                summary: {
                    overallScore: summary.overallScore,
                    readinessLevel: summary.readinessLevel,
                    dimensionScores: summary.dimensionScores,
                    strongAreas: summary.strongAreas,
                    weakAreas: summary.weakAreas,
                    weakTopics: summary.weakTopics,
                    commonMistakes: summary.commonMistakes,
                    recommendations: summary.recommendations,
                    improvementPlan: summary.improvementPlan,
                    feedbackSummary: summary.feedbackSummary,
                    evidenceItems: summary.evidenceItems,
                },
                readinessImpact,
            },
        });
    } catch (err) {
        next(err);
    }
};

// ─── FULL REPORT ──────────────────────────────────────────────────────────────

/**
 * GET /api/v1/interview/engine/:id/report
 */
const engineReport = async (req, res, next) => {
    try {
        const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
        if (!interview) throw new ApiError(404, 'Interview session not found');
        if (interview.status !== 'completed') throw new ApiError(400, 'Interview is not yet completed');

        // Build full QA breakdown
        const qaBreakdown = interview.questions.map(q => {
            const answer = interview.answers.find(a => a.questionId === q.id);
            return {
                question: {
                    id: q.id,
                    text: q.questionText,
                    category: q.category,
                    difficulty: q.difficulty,
                    isFollowUp: q.isFollowUp || false,
                },
                answer: answer ? {
                    text: answer.answerText,
                    scores: answer.scores,
                    feedback: answer.feedback,
                    strengths: answer.strengths,
                    improvements: answer.improvements,
                    keywordsFound: answer.keywordsFound,
                    keywordsMissed: answer.keywordsMissed,
                    evidence: answer.evidence,
                    wordCount: answer.wordCount,
                    fillerWordCount: answer.fillerWordCount,
                    answeredAt: answer.answeredAt,
                } : null,
            };
        });

        res.json({
            success: true,
            data: {
                report: {
                    session: formatSession(interview),
                    summary: interview.summary,
                    readinessImpact: interview.readinessImpact,
                    qaBreakdown,
                },
            },
        });
    } catch (err) {
        next(err);
    }
};

// ─── HISTORY ──────────────────────────────────────────────────────────────────

/**
 * GET /api/v1/interview/engine/history
 * Query: { limit=10, page=1, status?, category? }
 */
const engineHistory = async (req, res, next) => {
    try {
        const { limit = 10, page = 1, status, interviewCategory } = req.query;
        const query = { user: req.user._id };
        if (status && ['in_progress', 'completed', 'abandoned'].includes(status)) query.status = status;
        if (interviewCategory && INTERVIEW_CATEGORIES.includes(interviewCategory)) query.interviewCategory = interviewCategory;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [interviews, total] = await Promise.all([
            Interview.find(query)
                .select('jobRole interviewCategory difficulty status totalQuestions answers summary.overallScore summary.readinessLevel readinessImpact durationSeconds startedAt completedAt')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Interview.countDocuments(query),
        ]);

        res.json({
            success: true,
            data: {
                interviews: interviews.map(i => ({
                    ...formatSession(i),
                    readinessImpact: i.readinessImpact || null,
                })),
                pagination: {
                    total,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(total / parseInt(limit)),
                },
            },
        });
    } catch (err) {
        next(err);
    }
};

// ─── VOICE TRANSCRIPT PROCESSING ─────────────────────────────────────────────

/**
 * Process a voice transcript from browser WebSpeech API
 * POST /api/v1/interview/engine/transcribe
 * Body: { transcript: string } — raw text from browser SpeechRecognition
 */
const engineTranscribe = async (req, res, next) => {
    try {
        const { transcript } = req.body;
        if (!transcript) throw new ApiError(400, 'transcript is required');

        const { cleanedText, wordCount, confidence } = processWebSpeechTranscript(transcript);
        const { valid, reason } = validateVoiceAnswer(cleanedText);

        res.json({
            success: true,
            data: {
                transcript: cleanedText,
                wordCount,
                confidence,
                valid,
                reason,
                whisperAvailable: isWhisperAvailable(),
            },
        });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    engineStart,
    engineGetSession,
    engineNextQuestion,
    engineSubmitAnswer,
    engineComplete,
    engineReport,
    engineHistory,
    engineTranscribe,
};
