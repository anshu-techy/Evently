const { body } = require('express-validator');

const createEventValidation = [
  body('title').trim().notEmpty(),
  body('description').trim().notEmpty(),
  body('category').trim().notEmpty(),
  body('startDate').isISO8601(),
  body('endDate').isISO8601(),
  body('startTime').notEmpty(),
  body('capacity').isInt({ min: 1 }),
  body('venueId').optional().isUUID(),
];

const createBookingValidation = [
  body('eventId').isUUID(),
  body('items').isArray({ min: 1 }),
  body('items.*.ticketTypeId').isUUID(),
  body('items.*.quantity').isInt({ min: 1 }),
];

module.exports = { createEventValidation, createBookingValidation };
