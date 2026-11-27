const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const { rateLimit } = require('../middleware/rateLimit');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

router.post('/register', limiter, register);
router.post('/login', limiter, login);

module.exports = router;
