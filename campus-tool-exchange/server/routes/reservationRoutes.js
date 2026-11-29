const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const {
  createReservation,
  getReservationById,
  getMyReservations,
  getIncomingReservations,
  updateReservationStatus,
} = require('../controllers/reservationController');
const { saveReview } = require('../controllers/reviewController');
const { createDamageReport, getDamageReports } = require('../controllers/damageController');
const { getMessages, sendMessage } = require('../controllers/messageController');

router.use(requireAuth); // every reservation route requires a logged-in student

router.post('/', createReservation);
router.get('/mine', getMyReservations);
router.get('/incoming', getIncomingReservations);
router.get('/:id', getReservationById);
router.patch('/:id/status', updateReservationStatus);
router.get('/:id/messages', getMessages);
router.post('/:id/messages', sendMessage);
router.put('/:id/review', saveReview);
router.post('/:id/damage-reports', createDamageReport);
router.get('/:id/damage-reports', getDamageReports);

module.exports = router;
