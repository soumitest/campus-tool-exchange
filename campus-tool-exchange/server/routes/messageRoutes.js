const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getConversations, getUnreadCount } = require('../controllers/messageController');

router.use(requireAuth);

router.get('/conversations', getConversations); // inbox list
router.get('/unread-count', getUnreadCount);     // badge in the menu

module.exports = router;
