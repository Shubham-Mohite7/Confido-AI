/**
 * Claim Model
 * 
 * Represents an unverified assertion made by the candidate.
 * E.g., a skill extracted from a resume.
 */
const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema(
    {
        candidate: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        source: {
            type: String,
            required: true,
            enum: ['Resume Upload', 'GitHub Readme', 'Manual Entry', 'LinkedIn'],
        },
        sourceRef: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Resume', // Can reference the specific document if applicable
        },
        type: {
            type: String,
            required: true,
            enum: ['Skill', 'Experience', 'Education', 'Project'],
        },
        value: {
            type: String,
            required: true,
            trim: true,
        },
        context: {
            type: String,
            trim: true, // e.g., the sentence from the resume where the skill was found
        },
        status: {
            type: String,
            required: true,
            enum: ['unverified', 'verifying', 'verified', 'refuted'],
            default: 'unverified',
        },

        // Recommended verification method — set by strategy engine
        verificationMethod: {
            type: String,
            default: null,
        },

        // Prevents duplicate active sessions for the same claim
        activeSessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'VerificationSession',
            default: null,
        },

        lastVerifiedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

claimSchema.index({ candidate: 1, status: 1 });

module.exports = mongoose.model('Claim', claimSchema);
