const express = require('express');
const { body, param, query } = require('express-validator');

const eventController = require('../controllers/event.controller');
const authenticate = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize('ORGANIZER'),
  [
    body('title').trim().notEmpty(),
    body('slug').trim().notEmpty(),
    body('description').trim().notEmpty(),
    body('category').trim().notEmpty(),
    body('startDate').isISO8601(),
    body('endDate').isISO8601(),
    body('capacity').isInt({ min: 1 }),
  ],
  validate,
  eventController.createEvent
);

router.get('/', [query('status').optional().isIn(['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED'])], validate, eventController.listEvents);

router.get('/:id', [param('id').notEmpty()], validate, eventController.getEventById);

router.put('/:id', authenticate, authorize('ORGANIZER'), [
  param('id').notEmpty(),
  body('title').optional().trim().notEmpty(),
  body('description').optional().trim().notEmpty(),
  body('category').optional().trim().notEmpty(),
], validate, eventController.updateEvent);

router.delete('/:id', authenticate, authorize('ORGANIZER'), [param('id').notEmpty()], validate, eventController.deleteEvent);

router.post('/:id/publish', authenticate, authorize('ORGANIZER'), [param('id').notEmpty()], validate, eventController.publishEvent);
router.post('/:id/cancel', authenticate, authorize('ORGANIZER'), [param('id').notEmpty()], validate, eventController.cancelEvent);

module.exports = router;

