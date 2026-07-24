const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getTools, getToolById, createTool, getCategories, getMyTools, deleteTool } = require('../controllers/toolController');

router.get('/categories/list', getCategories); // static list for filters/chips
router.get('/mine', requireAuth, getMyTools);   // tools owned by the logged-in user
router.get('/', getTools);                     // ?search=&category=&location=
router.get('/:id', getToolById);
router.post('/', requireAuth, createTool);
router.delete('/:id', requireAuth, deleteTool);

module.exports = router;
