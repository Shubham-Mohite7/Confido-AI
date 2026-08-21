/**
 * VerificationSession Model (Phase 4)
 *
 * A persistent session that governs the claim verification process.
 * Distinct from an Interview session in purpose:
 *   - Interview = practice / coaching
 *   - VerificationSession = evidence collection for a specific claim
 *
 * One VerificationSession targets one or more Claims.
 * On completion, it produces Evidence records and triggers VerificationNode recalculation.
 */
const mongoose = require('mongoose');

// A single question generated for this verification session
const sessionQuestionSchema = new mongoose.Schema(
    {
        id:               { type: String, required: true },
        questionText:     { type: String, required: true },
        expectedConcepts: [{ type: String }],
        questionOrder:    { type: Number, required: true },
        isFollowUp:       { type: Boolean, default: false },
        parentQuestionId: { type: String, default: null },
    },
    { _id: false }
);

// A candidate answer to a verification question
const sessionAnswerSchema = new mongoose.Schema(
    {
        questionId:   { type: String, required: true },
        questionText: { type: String, required: true },
        answerText:   { type: String, required: true },
        answeredAt:   { type: Date, default: Date.now },
        // Raw dimension scores captured at answer-time
        answerEvaluation: { type: mongoose.Schema.Types.Mixed, default: null },
    },
    { _id: false }
);

// Error log entry — used for failure tracing and session recovery
const errorLogEntrySchema = new mongoose.Schema(
    {
        stage:     { type: String },  // e.g., 'question_generation', 'evaluation', 'evidence_creation'
        message:   { type: String },
        timestamp: { type: Date, default: Date.now },
        retryable: { type: Boolean, default: true },
    },
    { _id: false }
);

const verificationSessionSchema = new mongoose.Schema(
    {
        // ── Ownership ────────────────────────────────────────────────────────
        candidate: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },

        // ── Target ───────────────────────────────────────────────────────────
        claimIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Claim',
                required: true,
            },
        ],
        capabilityIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Capability',
            },
        ],

        // ── Strategy ─────────────────────────────────────────────────────────
        verificationMethod: {
            type: String,
            required: true,
            enum: [
                'Claim-Targeted Interview',
                'Code Execution Test',
                'GitHub Repo Analysis',
                'Structured Behavioral Interview',
            ],
        },
        strategyRationale: {
            type: String,
            trim: true,
        },

        // ── Status ────────────────────────────────────────────────────────────
        status: {
            type: String,
            enum: ['pending', 'in_progress', 'completed', 'failed', 'expired'],
            default: 'pending',
        },

        // ── Session Content ───────────────────────────────────────────────────
        questions:  [sessionQuestionSchema],
        answers:    [sessionAnswerSchema],

        // ── Evaluation ────────────────────────────────────────────────────────
        // Set on completion — the aggregate structured evaluation
        sessionEvaluation: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },

        // ── Outputs ───────────────────────────────────────────────────────────
        evidenceIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Evidence',
            },
        ],
        // If session uses existing interview engine
        interviewRef: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Interview',
            default: null,
        },

        // ── Error Recovery ────────────────────────────────────────────────────
        errorLog: [errorLogEntrySchema],

        // ── Timestamps ───────────────────────────────────────────────────────
        startedAt:   { type: Date, default: null },
        completedAt: { type: Date, default: null },
        expiresAt:   { type: Date, default: null }, // sessions expire after 2h if not completed
    },
    {
        timestamps: true,
    }
);

verificationSessionSchema.index({ candidate: 1, status: 1 });
verificationSessionSchema.index({ candidate: 1, claimIds: 1 });

module.exports = mongoose.model('VerificationSession', verificationSessionSchema);
