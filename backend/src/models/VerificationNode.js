/**
 * VerificationNode Model — v2 (Phase 4)
 *
 * The scoring layer that connects Claim + Evidence[] + Capability.
 *
 * SCORING POLICY v1.0 (documented, configurable):
 *   Evidence weights by mechanism:
 *     Claim-Targeted Interview:       weight = 1.0
 *     Code Execution Test:            weight = 1.5
 *     GitHub Repo Analysis:           weight = 0.8
 *     Structured Behavioral Interview: weight = 0.7
 *
 *   Individual evidence confidence contribution:
 *     evidenceScore 0–39:    → 0.25
 *     evidenceScore 40–59:   → 0.40
 *     evidenceScore 60–79:   → 0.60
 *     evidenceScore 80–100:  → 0.85
 *
 *   Status thresholds:
 *     confidenceScore < 0.30                     → UNVERIFIED
 *     confidenceScore >= 0.30 and < 0.70         → PARTIALLY_VERIFIED
 *     confidenceScore >= 0.70                    → VERIFIED
 *     any contradicting evidence present         → CONTRADICTED (overrides all)
 */
const mongoose = require('mongoose');

// Individual evidence item entry in this node
const evidenceItemSchema = new mongoose.Schema(
    {
        evidenceId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Evidence', required: true },
        evidenceScore:  { type: Number, min: 0, max: 100, required: true },
        mechanismType:  { type: String, required: true },
        weight:         { type: Number, required: true },
        contribution:   { type: Number, required: true }, // weighted contribution (0–1)
        hasContradiction: { type: Boolean, default: false },
        addedAt:        { type: Date, default: Date.now },
    },
    { _id: false }
);

// Immutable history log entry — never deleted
const historyEntrySchema = new mongoose.Schema(
    {
        previousStatus:    { type: String },
        newStatus:         { type: String },
        previousConfidence: { type: Number },
        newConfidence:     { type: Number },
        reason:            { type: String },
        changedAt:         { type: Date, default: Date.now },
        policyVersion:     { type: String, default: '1.0' },
    },
    { _id: false }
);

const verificationNodeSchema = new mongoose.Schema(
    {
        candidate: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        claim: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Claim',
            required: true,
            unique: true,  // one node per claim
        },
        capability: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Capability',
            default: null,
        },

        // Evidence items feeding this node
        evidenceItems: [evidenceItemSchema],

        // Computed confidence (0–1)
        confidenceScore: {
            type: Number,
            min: 0,
            max: 1,
            default: 0,
        },

        // Status derived from policy
        verificationStatus: {
            type: String,
            enum: ['UNVERIFIED', 'PARTIALLY_VERIFIED', 'VERIFIED', 'CONTRADICTED'],
            default: 'UNVERIFIED',
        },

        // Which policy version computed this
        policyVersion: {
            type: String,
            default: '1.0',
        },

        lastEvaluatedAt: {
            type: Date,
            default: null,
        },

        // Append-only history — never truncated
        historyLog: [historyEntrySchema],
    },
    {
        timestamps: true,
    }
);

verificationNodeSchema.index({ candidate: 1, claim: 1 });

module.exports = mongoose.model('VerificationNode', verificationNodeSchema);
