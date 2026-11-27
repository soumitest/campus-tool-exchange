const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getConversations, deleteConversation, getUnreadCount } = require('../controllers/messageController');

router.use(requireAuth);

router.get('/conversations', getConversations); // inbox list
router.delete('/conversations/:id', deleteConversation);
router.get('/unread-count', getUnreadCount);     // badge in the menu

module.exports = router;
