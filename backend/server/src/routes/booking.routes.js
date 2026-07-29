const express = require('express');
const { body } = require('express-validator');

const bookingController = require('../controllers/booking.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');

const router = express.Router();

// POST /api/bookings
router.post(
  '/',
  authenticate,
  [
    body('eventId').notEmpty(),
    body('ticketTypeId').notEmpty(),
    body('quantity').isInt({ min: 1 }),
    body('seatIds').optional().isArray(),
    body('promoCode').optional().trim().isLength({ max: 64 }),
  ],
  validate,
  bookingController.createBooking
);

router.get('/', authenticate, bookingController.listBookings);

module.exports = router;

