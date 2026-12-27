const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Contact name is required'],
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
        jobTitle: { type: String, trim: true, maxlength: 100 },
        company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Owner is required']
        },
        isArchived: { type: Boolean, default: false }
    },
    { timestamps: true }
);

contactSchema.index({ owner: 1, email: 1 });
contactSchema.index({ owner: 1, phone: 1 });

module.exports = mongoose.model('Contact', contactSchema);