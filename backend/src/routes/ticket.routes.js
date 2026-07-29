const express = require('express');
const ticketController = require('../controllers/ticket.controller');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/events/:eventId/seats', ticketController.getSeats);
router.post('/events/:eventId/seats', authenticate, authorize('ORGANIZER', 'ADMIN'), ticketController.createSeatMap);
router.post('/events/:eventId/seats/reserve', authenticate, ticketController.reserveSeats);
router.post('/events/:eventId/seats/release', authenticate, ticketController.releaseSeats);
router.post('/scan', authenticate, authorize('ORGANIZER', 'ADMIN'), ticketController.scanQR);
router.get('/wallet', authenticate, ticketController.getWallet);
router.get('/:ticketId/pdf', authenticate, ticketController.downloadTicketPDF);

module.exports = router;
