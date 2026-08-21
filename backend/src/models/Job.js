const mongoose = require('mongoose');

const jobRequirementSchema = new mongoose.Schema({
    skill: { type: String, required: true, trim: true },
    type: { type: String, enum: ['REQUIRED', 'PREFERRED'], default: 'REQUIRED' }
}, { _id: false });

const jobSchema = new mongoose.Schema(
    {
        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            required: [true, 'Organization is required']
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Creator is required']
        },
        title: {
            type: String,
            required: [true, 'Job title is required'],
            trim: true,
        },
        description: {
            type: String,
            required: [true, 'Job description is required'],
        },
        location: {
            type: String,
            trim: true,
            default: 'Remote'
        },
        employmentType: {
            type: String,
            enum: ['Full-time', 'Part-time', 'Contract', 'Internship'],
            default: 'Full-time'
        },
        experienceLevel: {
            type: String,
            trim: true,
            default: 'Entry level'
        },
        salaryRange: {
            type: String,
            trim: true,
            default: null
        },
        applicationDeadline: {
            type: Date,
            default: null
        },
        status: {
            type: String,
            enum: ['DRAFT', 'PUBLISHING', 'PUBLISHED', 'PAUSED', 'CLOSED', 'ARCHIVED', 'FAILED'],
            default: 'DRAFT'
        },
        requirements: [jobRequirementSchema]
    },
    {
        timestamps: true,
    }
);

// Indexes
jobSchema.index({ organization: 1 });
jobSchema.index({ status: 1 });
jobSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Job', jobSchema);
