const mongoose = require('mongoose');

const driveEligibilitySchema = new mongoose.Schema({
    cgpa: { type: Number, min: 0, max: 10, default: null },
    maxArrears: { type: Number, min: 0, default: null },
    allowedDepartments: [{ type: String }],
    graduationYears: [{ type: Number }]
}, { _id: false });

const driveDatesSchema = new mongoose.Schema({
    registrationOpens: { type: Date, required: true },
    registrationCloses: { type: Date, required: true },
    assessment: { type: Date, default: null },
    interview: { type: Date, default: null },
    result: { type: Date, default: null }
}, { _id: false });

const placementDriveSchema = new mongoose.Schema(
    {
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
        name: {
            type: String,
            required: [true, 'Drive name is required'],
            trim: true
        },
        jobs: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Job'
        }],
        eligibilityRules: {
            type: driveEligibilitySchema,
            default: () => ({})
        },
        dates: {
            type: driveDatesSchema,
            required: true
        },
        status: {
            type: String,
            enum: ['DRAFT', 'OPEN', 'CLOSED', 'COMPLETED', 'CANCELLED'],
            default: 'DRAFT'
        }
    },
    {
        timestamps: true,
    }
);

// Indexes
placementDriveSchema.index({ college: 1 });
placementDriveSchema.index({ company: 1 });
placementDriveSchema.index({ status: 1 });

module.exports = mongoose.model('PlacementDrive', placementDriveSchema);
