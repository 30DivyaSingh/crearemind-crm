const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Lead name is required'],
            trim: true,
            maxlength: 100
        },
        email: {
            type: String,
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, 'Enter a valid email']
        },
        phone: { type: String, trim: true, maxlength: 20, validate: [require('../utils/isValidPhone'), 'Enter a valid phone number (10 to 15 digits)'] },
        companyName: { type: String, trim: true, maxlength: 150 },
        source: { type: String, trim: true, maxlength: 50 },
        status: {
            type: String,
            enum: ['New', 'Contacted', 'Qualified', 'Converted'],
            default: 'New'
        },
        notes: { type: String, trim: true, maxlength: 1000 },
        company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
        contact: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact' },
        deal: { type: mongoose.Schema.Types.ObjectId, ref: 'Deal' },
        convertedAt: { type: Date },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Owner is required']
        },
        isArchived: { type: Boolean, default: false }
    },
    { timestamps: true }
);

leadSchema.index({ owner: 1, status: 1 });
leadSchema.index({ owner: 1, email: 1 });
leadSchema.index({ owner: 1, phone: 1 });

module.exports = mongoose.model('Lead', leadSchema);