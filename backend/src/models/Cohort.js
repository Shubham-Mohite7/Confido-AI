const mongoose = require('mongoose');

const cohortSchema = new mongoose.Schema(
    {
        college: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: [true, 'College reference is required']
        },
        name: {
            type: String,
            required: [true, 'Cohort name is required'],
            trim: true
        },
        graduationYear: {
            type: Number,
            required: [true, 'Graduation year is required']
        },
        department: {
            type: String,
            required: [true, 'Department is required'],
            trim: true
        },
        program: {
            type: String,
            trim: true,
            default: null
        },
        status: {
            type: String,
            enum: ['ACTIVE', 'INACTIVE'],
            default: 'ACTIVE'
        }
    },
    {
        timestamps: true,
    }
);

// Indexes
cohortSchema.index({ college: 1 });
cohortSchema.index({ college: 1, name: 1 }, { unique: true });
cohortSchema.index({ graduationYear: 1 });
cohortSchema.index({ department: 1 });

module.exports = mongoose.model('Cohort', cohortSchema);
