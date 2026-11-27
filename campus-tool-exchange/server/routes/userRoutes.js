const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getMe, updateMe, getPublicProfile } = require('../controllers/userController');

router.get('/me', requireAuth, getMe);
router.put('/me', requireAuth, updateMe);
router.get('/:id', requireAuth, getPublicProfile); // after /me so "me" is not read as an id

module.exports = router;
