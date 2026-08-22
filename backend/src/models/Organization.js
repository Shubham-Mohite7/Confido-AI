const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Organization name is required'],
            trim: true,
        },
        website: {
            type: String,
            trim: true,
            default: null,
        },
        logo: {
            type: String,
            trim: true,
            default: null,
        },
        description: {
            type: String,
            trim: true,
            default: null,
        },
        organizationType: {
            type: String,
            enum: ['COMPANY', 'COLLEGE'],
            default: 'COMPANY'
        },
        domain: {
            type: String,
            trim: true,
            default: null
        },
        recruiters: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true,
    }
);

// Indexes
organizationSchema.index({ name: 'text' });

module.exports = mongoose.model('Organization', organizationSchema);
