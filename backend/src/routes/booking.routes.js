const express = require('express');
const bookingController = require('../controllers/booking.controller');
const ticketController = require('../controllers/ticket.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');
const { createBookingValidation } = require('../validations/booking.validation');

const router = express.Router();

router.use(authenticate);

router.post('/', createBookingValidation, validate, bookingController.createBooking);
router.post('/validate-promo', bookingController.validatePromoCode);
router.get('/my', bookingController.getMyBookings);
router.get('/wallet', ticketController.getWallet);
router.get('/:id', bookingController.getBooking);
router.patch('/:id/cancel', bookingController.cancelBooking);

module.exports = router;
