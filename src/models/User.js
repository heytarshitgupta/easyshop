const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    // BUSINESS DETAILS
    businessCategory: { type: String, default: 'General' },
    otherCategory: { type: String, default: '' },
    gstNo: { type: String, default: '' },
    address: { type: String, default: '' },
    businessDescription: { type: String, default: '' },
    // INVITE CODE — auto-generated unique varchar from seller id and date joined
    inviteCode: {
        type: String,
        unique: true,
        sparse: true
    },
    // BLOCKED STATUS
    isBlocked: { type: Boolean, default: false }
}, { timestamps: true });

userSchema.pre('save', function (next) {
    if (!this.inviteCode) {
        const date = this.createdAt || new Date();
        const yy = date.getFullYear().toString().slice(-2);
        const mm = (date.getMonth() + 1).toString().padStart(2, '0');
        const idPart = this._id ? this._id.toString().slice(-4).toUpperCase() : Math.random().toString(36).slice(-4).toUpperCase();
        this.inviteCode = `${idPart}${mm}${yy}`;
    }
    next();
});

module.exports = mongoose.model('User', userSchema);
