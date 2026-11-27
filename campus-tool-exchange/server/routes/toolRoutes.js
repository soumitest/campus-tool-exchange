const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const {
  getTools, getMyTools, getToolById, getToolImage, createTool, updateTool, deleteTool, getCategories,
} = require('../controllers/toolController');

router.get('/categories/list', getCategories); // static list for filters/chips
router.get('/mine', requireAuth, getMyTools);  // must stay above "/:id"
router.get('/', getTools);                     // ?search=&category=&location=
router.get('/:id/image', getToolImage);
router.get('/:id', getToolById);
router.post('/', requireAuth, createTool);
router.put('/:id', requireAuth, updateTool);
router.delete('/:id', requireAuth, deleteTool);

module.exports = router;
