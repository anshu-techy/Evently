const express = require('express');
const { body } = require('express-validator');

const refundController = require('../controllers/refund.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/', authenticate, [
  body('bookingId').notEmpty(),
  body('reason').optional().isString().isLength({ max: 500 }),
], validate, refundController.requestRefund);

module.exports = router;

