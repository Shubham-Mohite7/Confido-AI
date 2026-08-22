const mongoose = require('mongoose');

const placementOutcomeSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Student reference is required']
        },
        college: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: [true, 'College reference is required']
        },
        company: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: [true, 'Company reference is required']
        },
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Job',
            required: [true, 'Job reference is required']
        },
        drive: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PlacementDrive',
            default: null
        },
        application: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Application',
            required: [true, 'Application reference is required']
        },
        package: {
            type: String, // String representation e.g., "12 LPA" or hidden
            default: null
        },
        placementDate: {
            type: Date,
            default: Date.now
        },
        outcome: {
            type: String,
            enum: ['OFFERED', 'ACCEPTED', 'DECLINED', 'JOINED', 'WITHDRAWN'],
            required: true
        }
    },
    {
        timestamps: true,
    }
);

// Indexes
placementOutcomeSchema.index({ student: 1, job: 1 }, { unique: true });
placementOutcomeSchema.index({ college: 1 });
placementOutcomeSchema.index({ company: 1 });
placementOutcomeSchema.index({ outcome: 1 });

module.exports = mongoose.model('PlacementOutcome', placementOutcomeSchema);
