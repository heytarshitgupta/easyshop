const User = require('../models/User');
const crypto = require('crypto');

// POST /settings/regenerate-invite-code
const regenerateInviteCode = async (req, res) => {
    try {
        let newCode;
        let exists = true;
        // Generate until unique
        while (exists) {
            newCode = crypto.randomBytes(3).toString('hex').toUpperCase();
            exists = await User.findOne({ inviteCode: newCode });
        }
        await User.findByIdAndUpdate(req.session.user.id, { inviteCode: newCode });
        // Update session too so dashboard reflects new code
        req.session.user.inviteCode = newCode;
        res.json({ success: true, inviteCode: newCode });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Failed to regenerate' });
    }
};

// GET /settings/invite-code — returns current invite code as JSON
const getInviteCode = async (req, res) => {
    try {
        const user = await User.findById(req.session.user.id).select('inviteCode username');
        res.json({ inviteCode: user.inviteCode, username: user.username });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { regenerateInviteCode, getInviteCode };
