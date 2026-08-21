/**
 * Capability Model
 * 
 * Represents a standardized taxonomy of skills and competencies.
 */
const mongoose = require('mongoose');

const capabilitySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            unique: true,
        },
        category: {
            type: String,
            required: true,
            enum: ['Technical', 'Behavioral', 'Domain', 'Tool', 'Other'],
        },
        description: {
            type: String,
            trim: true,
        },
        levelFramework: {
            type: String,
            enum: ['Entry', 'Mid', 'Senior', 'Lead', 'Principal'],
        },
        aliases: [
            {
                type: String,
                trim: true,
            },
        ],
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Capability', capabilitySchema);
