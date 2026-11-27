const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getSummary, getMine, saveRating } = require('../controllers/ratingController');

router.get('/', getSummary);
router.get('/me', requireAuth, getMine);
router.put('/', requireAuth, saveRating);

module.exports = router;
