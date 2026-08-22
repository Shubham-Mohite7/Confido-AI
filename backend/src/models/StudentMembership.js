const mongoose = require('mongoose');

const studentMembershipSchema = new mongoose.Schema(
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
        cohort: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Cohort',
            default: null
        },
        department: {
            type: String,
            trim: true,
            default: null
        },
        graduationYear: {
            type: Number,
            default: null
        },
        cgpa: {
            type: Number,
            min: 0,
            max: 10,
            default: null
        },
        activeArrears: {
            type: Number,
            min: 0,
            default: 0
        },
        status: {
            type: String,
            enum: ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED'],
            default: 'ACTIVE'
        },
        joinedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true,
    }
);

// Indexes
studentMembershipSchema.index({ student: 1, college: 1 }, { unique: true });
studentMembershipSchema.index({ college: 1 });
studentMembershipSchema.index({ cohort: 1 });
studentMembershipSchema.index({ graduationYear: 1 });

module.exports = mongoose.model('StudentMembership', studentMembershipSchema);
