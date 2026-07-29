const express = require('express');
const { body } = require('express-validator');

const paymentController = require('../controllers/payment.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/create', authenticate, [
  body('bookingId').notEmpty(),
], validate, paymentController.createPayment);

// Stripe webhook
router.post('/webhook', express.raw({ type: 'application/json' }), paymentController.handleWebhook);

module.exports = router;

