const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middlewares/authMiddleware');
const { regenerateInviteCode, getInviteCode } = require('../controllers/settingsController');

router.get('/invite-code', isAuthenticated, getInviteCode);
router.post('/regenerate-invite-code', isAuthenticated, regenerateInviteCode);

module.exports = router;
