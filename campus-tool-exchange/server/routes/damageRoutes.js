const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { resolveDamageReport } = require('../controllers/damageController');

router.patch('/:id/resolve', requireAuth, resolveDamageReport);

module.exports = router;
