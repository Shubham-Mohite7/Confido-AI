const mongoose = require('mongoose');

const matchRequirementCoverageSchema = new mongoose.Schema({
    skill: { type: String, required: true },
    type: { type: String, enum: ['REQUIRED', 'PREFERRED'], required: true },
    status: { type: String, enum: ['VERIFIED', 'PARTIALLY_VERIFIED', 'CLAIMED', 'MISSING', 'CONTRADICTED'], required: true },
    evidenceScore: { type: Number, default: 0 },
    verificationConfidence: { type: Number, default: 0 },
    verificationNodeId: { type: mongoose.Schema.Types.ObjectId, ref: 'VerificationNode', default: null }
}, { _id: false });

const matchSnapshotSchema = new mongoose.Schema({
    overallMatch: { type: Number, min: 0, max: 100, default: 0 },
    evidenceCoverage: { type: Number, min: 0, max: 100, default: 0 },
    requiredCoveragePercentage: { type: Number, min: 0, max: 100, default: 0 },
    requirements: [matchRequirementCoverageSchema],
    calculatedAt: { type: Date, default: Date.now }
}, { _id: false });

const verificationRequestSchema = new mongoose.Schema({
    skill: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'SENT', 'STARTED', 'COMPLETED', 'EXPIRED', 'CANCELLED'], default: 'PENDING' },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedAt: { type: Date, default: Date.now },
    verificationSessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'VerificationSession', default: null }
});

const applicationTimelineEventSchema = new mongoose.Schema({
    eventType: { 
        type: String, 
        enum: [
            'APPLICATION_CREATED', 'APPLICATION_SUBMITTED', 'STATUS_CHANGED', 
            'VERIFICATION_REQUESTED', 'VERIFICATION_STARTED', 'VERIFICATION_COMPLETED', 
            'EVIDENCE_CREATED', 'MATCH_RECALCULATED', 'INTERVIEW_REQUESTED', 
            'OFFER_CREATED', 'APPLICATION_REJECTED', 'APPLICATION_WITHDRAWN'
        ], 
        required: true 
    },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    timestamp: { type: Date, default: Date.now },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    summary: { type: String, default: '' }
}, { _id: false });

const applicationSchema = new mongoose.Schema(
    {
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Job',
            required: [true, 'Job reference is required']
        },
        candidate: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Candidate reference is required']
        },
        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: [true, 'Organization reference is required']
        },
        college: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            default: null
        },
        drive: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PlacementDrive',
            default: null
        },
        status: {
            type: String,
            enum: ['SUBMITTING', 'APPLIED', 'SCREENING', 'ASSESSMENT', 'INTERVIEW', 'SHORTLISTED', 'OFFER', 'HIRED', 'REJECTED', 'WITHDRAWN', 'FAILED'],
            default: 'APPLIED'
        },
        appliedAt: {
            type: Date,
            default: Date.now
        },
        // Immutable snapshot of the match at the time of application
        initialMatchSnapshot: {
            type: matchSnapshotSchema,
            default: () => ({})
        },
        // Live match state that recalculates when verification nodes update
        currentMatchSnapshot: {
            type: matchSnapshotSchema,
            default: () => ({})
        },
        verificationRequests: [verificationRequestSchema],
        timeline: [applicationTimelineEventSchema],
        recruiterNotes: {
            type: String,
            default: ''
        }
    },
    {
        timestamps: true,
    }
);

// Indexes
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true }); // Prevent duplicate applications
applicationSchema.index({ organization: 1 });
applicationSchema.index({ college: 1 });
applicationSchema.index({ drive: 1 });
applicationSchema.index({ status: 1 });
applicationSchema.index({ candidate: 1 });

module.exports = mongoose.model('Application', applicationSchema);
