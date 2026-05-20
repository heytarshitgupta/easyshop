const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');

// POST /feedback/submit — save feedback from seller or customer
router.post('/submit', async (req, res) => {
    try {
        const { type, message } = req.body;
        let fromType, fromId;
        
        if (req.session.user) {
            fromType = 'seller';
            fromId = req.session.user.id;
        } else if (req.session.customerId) {
            fromType = 'customer';
            fromId = req.session.customerId;
        } else {
            return res.status(401).json({ success: false, message: 'Not logged in' });
        }

        await Feedback.create({ type, fromType, fromId, message });
        res.json({ success: true, message: 'Feedback submitted! Thank you.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Failed to submit feedback' });
    }
});

module.exports = router;
