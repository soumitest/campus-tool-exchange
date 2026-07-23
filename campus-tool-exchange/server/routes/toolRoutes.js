const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getTools, getToolById, createTool, getCategories } = require('../controllers/toolController');

router.get('/categories/list', getCategories); // static list for filters/chips
router.get('/', getTools);                     // ?search=&category=&location=
router.get('/:id', getToolById);
router.post('/', requireAuth, createTool);

module.exports = router;
