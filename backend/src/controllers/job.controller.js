const Job = require('../models/Job');
const Organization = require('../models/Organization');
const Application = require('../models/Application');
const { createJob } = require('../services/jobService');
const { calculateEvidenceMatch } = require('../services/evidenceMatchingService');
const { ApiError } = require('../middlewares/errorHandler');

/**
 * Get all jobs (For students it shows PUBLISHED, for recruiters it shows their org's jobs)
 * GET /api/v1/jobs
 */
const getJobs = async (req, res, next) => {
    try {
        let query = {};
        
        if (req.user.userType === 'student') {
            query.status = 'PUBLISHED';
        } else if (req.user.userType === 'recruiter') {
            // Find recruiter's organization
            const org = await Organization.findOne({ recruiters: req.user._id });
            if (org) {
                query.organization = org._id;
            } else {
                return res.status(200).json({ success: true, data: { count: 0, jobs: [] } });
            }
        }

        const jobs = await Job.find(query)
            .populate('organization', 'name logo')
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            data: {
                count: jobs.length,
                jobs
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create a new Job
 * POST /api/v1/jobs
 */
const createNewJob = async (req, res, next) => {
    try {
        if (req.user.userType !== 'recruiter' && req.user.role !== 'admin') {
            throw new ApiError(403, 'Only recruiters can create jobs');
        }

        let org = await Organization.findOne({ recruiters: req.user._id });
        if (!org) {
            // Create a default org for this recruiter if none exists
            org = await Organization.create({
                name: req.body.companyName || `${req.user.name}'s Company`,
                recruiters: [req.user._id]
            });
        }

        const jobData = {
            ...req.body,
            organization: org._id
        };

        const job = await createJob(jobData, req.user._id);

        res.status(201).json({
            success: true,
            data: { job }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get Job by ID (Includes Match Preview for students)
 * GET /api/v1/jobs/:id
 */
const getJobById = async (req, res, next) => {
    try {
        const job = await Job.findById(req.params.id)
            .populate('organization', 'name website logo')
            .lean();

        if (!job) {
            throw new ApiError(404, 'Job not found');
        }

        let matchPreview = null;
        let application = null;

        if (req.user.userType === 'student') {
            // Calculate evidence match for the student looking at the job
            matchPreview = await calculateEvidenceMatch(job.requirements, req.user._id);

            // Check if they already applied
            application = await Application.findOne({ job: job._id, candidate: req.user._id }).lean();
        } else if (req.user.userType === 'recruiter') {
            // Check auth
            const org = await Organization.findOne({ recruiters: req.user._id });
            if (!org || org._id.toString() !== job.organization._id.toString()) {
                throw new ApiError(403, 'Not authorized to view this job');
            }
        }

        res.status(200).json({
            success: true,
            data: { 
                job,
                matchPreview,
                application
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update Job Status (e.g. Publish)
 * PATCH /api/v1/jobs/:id/status
 */
const updateJobStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        const job = await Job.findById(req.params.id);

        if (!job) throw new ApiError(404, 'Job not found');

        const org = await Organization.findOne({ recruiters: req.user._id });
        if (!org || org._id.toString() !== job.organization.toString()) {
            throw new ApiError(403, 'Not authorized');
        }

        job.status = status;
        await job.save();

        res.status(200).json({
            success: true,
            data: { job }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getJobs,
    createNewJob,
    getJobById,
    updateJobStatus
};
