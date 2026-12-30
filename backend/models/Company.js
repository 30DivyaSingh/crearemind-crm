const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Company name is required'],
            trim: true,
            maxlength: 150
        },
        industry: { type: String, trim: true, maxlength: 100 },
        website: { type: String, trim: true, maxlength: 200 },
        email: {
            type: String,
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, 'Enter a valid email']
        },
        phone: { type: String, trim: true, maxlength: 20, validate: [require('../utils/isValidPhone'), 'Enter a valid phone number (10 to 15 digits)'] },
        address: { type: String, trim: true, maxlength: 300 },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Owner is required']
        },
        isArchived: { type: Boolean, default: false }
    },
    { timestamps: true }
);

companySchema.index({ owner: 1, name: 1 });

module.exports = mongoose.model('Company', companySchema);