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
 * GET /api/v1/claims/candidate/:candidateId
 */
const getCandidateClaims = async (req, res, next) => {
    try {
        const { candidateId } = req.params;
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
