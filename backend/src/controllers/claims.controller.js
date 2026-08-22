/**
 * Claims Controller
 * 
 * Handles fetching unverified and verified claims for a candidate.
 */
const Claim = require('../models/Claim');
const { ApiError } = require('../middlewares/errorHandler');

/**
 * Get claims for the currently logged in candidate
 * GET /api/v1/claims/me
 */
const getMyClaims = async (req, res, next) => {
    try {
        const claims = await Claim.find({ candidate: req.user._id }).sort({ createdAt: -1 });
        
        res.status(200).json({
            success: true,
            data: {
                claims
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get claims for a specific candidate (Recruiter/Admin access)
 * SECURITY: Recruiters can only view claims for candidates who applied to their org.
 * GET /api/v1/claims/candidate/:candidateId
 */
const getCandidateClaims = async (req, res, next) => {
    try {
        const { candidateId } = req.params;

        // Admins/superadmins can view any candidate's claims
        if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
            const Organization = require('../models/Organization');
            const Application = require('../models/Application');

            const org = await Organization.findOne({ recruiters: req.user._id });
            if (!org) {
                throw new ApiError(403, 'You are not associated with any organization');
            }

            const hasApplication = await Application.exists({
                candidate: candidateId,
                organization: org._id,
            });

            if (!hasApplication) {
                throw new ApiError(403, 'You do not have access to this candidate\'s claims');
            }
        }

        const claims = await Claim.find({ candidate: candidateId }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: {
                claims
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyClaims,
    getCandidateClaims
};
