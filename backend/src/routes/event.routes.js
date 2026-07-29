const express = require('express');
const eventController = require('../controllers/event.controller');
const ticketController = require('../controllers/ticket.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');
const upload = require('../middleware/upload');
const { createEventValidation } = require('../validations/event.validation');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', optionalAuth, eventController.getEvents);
router.get('/categories', eventController.getCategories);
router.get('/organizer/mine', authenticate, authorize('ORGANIZER', 'ADMIN'), eventController.getOrganizerEvents);
router.get('/:id', optionalAuth, eventController.getEvent);
router.post('/', authenticate, authorize('ORGANIZER', 'ADMIN'), upload.single('banner'), createEventValidation, validate, eventController.createEvent);
router.put('/:id', authenticate, authorize('ORGANIZER', 'ADMIN'), upload.single('banner'), eventController.updateEvent);
router.delete('/:id', authenticate, authorize('ORGANIZER', 'ADMIN'), eventController.deleteEvent);
router.patch('/:id/publish', authenticate, authorize('ORGANIZER', 'ADMIN'), eventController.publishEvent);
router.patch('/:id/cancel', authenticate, authorize('ORGANIZER', 'ADMIN'), eventController.cancelEvent);

router.get('/:eventId/seats', ticketController.getSeats);
router.post('/:eventId/seats', authenticate, authorize('ORGANIZER', 'ADMIN'), ticketController.createSeatMap);
router.post('/:eventId/seats/reserve', authenticate, ticketController.reserveSeats);
router.post('/:eventId/seats/release', authenticate, ticketController.releaseSeats);

module.exports = router;
