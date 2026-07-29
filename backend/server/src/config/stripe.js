const Stripe = require('stripe');
const config = require('./index');

// Stripe Connect client. Uses the platform secret key.
const stripe = new Stripe(config.stripe.secretKey, {
  apiVersion: '2024-06-20',
});

module.exports = stripe;

