const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        name:{
            type: String,
            required: true,
            trim: true
        },
        email:{
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },
        password:{
            type: String,
            required: true,
            minlength: 8,
            select: false
        },
        role:{
            type: String,
            enum: ['sales_rep', 'manager'],
            default: 'sales_rep'
        },
        isActive:{
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);
    
const User = mongoose.model('User', userSchema);

module.exports = User;