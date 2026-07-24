const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getConversations, getThread, sendMessage } = require('../controllers/messageController');

router.use(requireAuth); // every message route requires a logged-in student

router.get('/', getConversations);
router.get('/:toolId/:otherUserId', getThread);
router.post('/', sendMessage);

module.exports = router;
