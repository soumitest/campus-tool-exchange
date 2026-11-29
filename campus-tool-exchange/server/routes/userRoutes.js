const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { rateLimit } = require('../middleware/rateLimit');
const { getMe, updateMe, getPublicProfile, setAvatar, removeAvatar, getAvatar, deleteMe } = require('../controllers/userController');

router.get('/me', requireAuth, getMe);
router.put('/me', requireAuth, updateMe);
router.delete('/me', requireAuth, rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), deleteMe);
router.put('/me/avatar', requireAuth, setAvatar);
router.delete('/me/avatar', requireAuth, removeAvatar);
router.get('/:id/avatar', getAvatar); // public: used by <img> tags
router.get('/:id', requireAuth, getPublicProfile); // after /me so "me" is not read as an id

module.exports = router;
