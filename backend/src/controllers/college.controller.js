const { ApiError } = require('../middlewares/errorHandler');
const StudentMembership = require('../models/StudentMembership');
const Cohort = require('../models/Cohort');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Organization = require('../models/Organization');
const { getCollegeMetrics } = require('../services/collegeMetricsService');
const { checkEligibility } = require('../services/eligibilityService');

// Helper to get collegeId from the authenticated placement officer
const getCollegeId = async (req) => {
    // Assuming placement officers are assigned to an Organization with type 'COLLEGE'
    // For MVP, we will find the organization where they are a recruiter/member
    const org = await Organization.findOne({ recruiters: req.user._id, organizationType: 'COLLEGE' });
    if (!org) {
        throw new ApiError(403, 'User is not associated with any college organization');
    }
    return org._id;
};

// GET /api/v1/college/dashboard
exports.getDashboardMetrics = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        const metrics = await getCollegeMetrics(collegeId);
        res.status(200).json({ success: true, data: metrics });
    } catch (error) {
        next(error);
    }
};

// GET /api/v1/college/students
exports.getStudents = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        const students = await StudentMembership.find({ college: collegeId })
            .populate('student', 'name email currentRole targetRole')
            .populate('cohort', 'name graduationYear')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, data: { students } });
    } catch (error) {
        next(error);
    }
};

// GET /api/v1/college/cohorts
exports.getCohorts = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        const cohorts = await Cohort.find({ college: collegeId }).sort({ graduationYear: -1, name: 1 });
        res.status(200).json({ success: true, data: { cohorts } });
    } catch (error) {
        next(error);
    }
};

// GET /api/v1/college/drives
exports.getDrives = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        const drives = await PlacementDrive.find({ college: collegeId })
            .populate('company', 'name logo')
            .populate('jobs', 'title status')
            .sort({ 'dates.registrationOpens': -1 });
            
        res.status(200).json({ success: true, data: { drives } });
    } catch (error) {
        next(error);
    }
};

// POST /api/v1/college/drives
exports.createDrive = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        
        const drive = await PlacementDrive.create({
            ...req.body,
            college: collegeId
        });

        res.status(201).json({ success: true, data: { drive } });
    } catch (error) {
        next(error);
    }
};

// GET /api/v1/college/drives/:id
exports.getDrive = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        const drive = await PlacementDrive.findOne({ _id: req.params.id, college: collegeId })
            .populate('company', 'name logo description')
            .populate('jobs');

        if (!drive) {
            throw new ApiError(404, 'Placement Drive not found');
        }

        res.status(200).json({ success: true, data: { drive } });
    } catch (error) {
        next(error);
    }
};

// POST /api/v1/college/drives/:id/publish
exports.publishDrive = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        const drive = await PlacementDrive.findOneAndUpdate(
            { _id: req.params.id, college: collegeId },
            { status: 'OPEN' },
            { new: true, runValidators: true }
        );

        if (!drive) {
            throw new ApiError(404, 'Placement Drive not found');
        }

        res.status(200).json({ success: true, data: { drive } });
    } catch (error) {
        next(error);
    }
};

// GET /api/v1/college/applications
exports.getApplications = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        const applications = await Application.find({ college: collegeId })
            .populate('candidate', 'name email')
            .populate('job', 'title')
            .populate('drive', 'name')
            .populate('organization', 'name')
            .sort({ appliedAt: -1 });

        res.status(200).json({ success: true, data: { applications } });
    } catch (error) {
        next(error);
    }
};

// POST /api/v1/college/students/invite (Mock for now)
exports.inviteStudent = async (req, res, next) => {
    try {
        const collegeId = await getCollegeId(req);
        // Implementation for inviting a student, finding/creating user, and creating StudentMembership
        // For Phase 6, we'll just return a success string.
        res.status(200).json({ success: true, message: 'Student invitation process initiated' });
    } catch (error) {
        next(error);
    }
};
