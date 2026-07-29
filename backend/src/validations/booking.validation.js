const { body } = require('express-validator');

const createBookingValidation = [
  body('eventId').isUUID(),
  body('items').isArray({ min: 1 }),
  body('items.*.ticketTypeId').isUUID(),
  body('items.*.quantity').isInt({ min: 1 }),
];

const scanQRValidation = [body('qrData').notEmpty()];

module.exports = { createBookingValidation, scanQRValidation };
