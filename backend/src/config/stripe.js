const Stripe = require('stripe');
const config = require('./index');

const stripe = config.stripe?.secretKey
  ? new Stripe(config.stripe.secretKey)
  : process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null;

module.exports = {
  stripe,
  platformFeePercent: parseFloat(process.env.STRIPE_PLATFORM_FEE_PERCENT || '5'),
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
};
