const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
    type: { type: String, enum: ['feedback', 'report'], required: true },
    fromType: { type: String, enum: ['seller', 'customer'], required: true },
    fromId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'fromType' },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['pending', 'reviewed', 'resolved'], default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
