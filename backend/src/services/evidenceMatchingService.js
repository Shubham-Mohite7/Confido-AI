const VerificationNode = require('../models/VerificationNode');
const Claim = require('../models/Claim');
require('../models/Capability');

/**
 * Calculates the match between a candidate's evidence profile and a job's requirements.
 * 
 * @param {Array} requirements - Array of Job requirements [{ skill: String, type: 'REQUIRED'|'PREFERRED' }]
 * @param {string} candidateId - The ID of the candidate User
 * @returns {Object} Match snapshot object
 */
const calculateEvidenceMatch = async (requirements, candidateId) => {
    try {
        // 1. Fetch Candidate's Verification Nodes
        const verificationNodes = await VerificationNode.find({ candidate: candidateId })
            .populate('capability claim')
            .lean();

    // 2. Fetch Candidate's Claims
    const claims = await Claim.find({ candidate: candidateId }).lean();

    const matchRequirements = [];
    let requiredTotal = 0;
    let requiredVerified = 0;
    let totalScoreSum = 0;

    for (const req of requirements) {
        const reqSkillLower = req.skill.toLowerCase().trim();
        
        if (req.type === 'REQUIRED') {
            requiredTotal++;
        }

        // Check if there is a verification node for this skill
        const matchingNode = verificationNodes.find(node => 
            node.capability?.name?.toLowerCase() === reqSkillLower || 
            (node.claim?.value?.toLowerCase() === reqSkillLower)
        );

        let status = 'MISSING';
        let evidenceScore = 0;
        let verificationConfidence = 0;
        let verificationNodeId = null;

        if (matchingNode) {
            status = matchingNode.verificationStatus; // VERIFIED, PARTIALLY_VERIFIED, CONTRADICTED, UNVERIFIED
            verificationConfidence = matchingNode.confidenceScore;
            evidenceScore = Math.round(verificationConfidence * 100);
            verificationNodeId = matchingNode._id;

            // Normalize 'UNVERIFIED' from Node to 'CLAIMED' in the match engine
            if (status === 'UNVERIFIED') {
                status = 'CLAIMED';
            }
        } else {
            // No node, check if there's a raw unverified claim
            const matchingClaim = claims.find(c => c.value?.toLowerCase() === reqSkillLower);
            if (matchingClaim) {
                status = 'CLAIMED';
            }
        }

        // Track verified requirements
        if (req.type === 'REQUIRED' && status === 'VERIFIED') {
            requiredVerified++;
        }

        totalScoreSum += evidenceScore;

        matchRequirements.push({
            skill: req.skill,
            type: req.type,
            status,
            evidenceScore,
            verificationConfidence,
            verificationNodeId
        });
    }

    // Calculate aggregations
    const requiredCoveragePercentage = requiredTotal > 0 
        ? Math.round((requiredVerified / requiredTotal) * 100) 
        : 100;
    
    const evidenceCoverage = requirements.length > 0 
        ? Math.round(totalScoreSum / requirements.length) 
        : 0;

    // Overall match is a weighted average of required coverage and overall evidence coverage
    const overallMatch = Math.round((requiredCoveragePercentage * 0.7) + (evidenceCoverage * 0.3));

        return {
            overallMatch,
            evidenceCoverage,
            requiredCoveragePercentage,
            requirements: matchRequirements,
            calculatedAt: new Date()
        };
    } catch (error) {
        console.error('Error in calculateEvidenceMatch:', error);
        throw error;
    }
};

module.exports = {
    calculateEvidenceMatch
};
