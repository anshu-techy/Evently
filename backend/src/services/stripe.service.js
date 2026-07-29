const Stripe = require('stripe');
const config = require('../config');

const PLACEHOLDER_KEY_PATTERN = /dummy|replace_me|your-secret|\.\.\.|xxx|evently/i;

const isStripeConfigured = () => {
  const key = config.stripe.secretKey?.trim();
  if (!key || PLACEHOLDER_KEY_PATTERN.test(key)) return false;
  return /^sk_(test|live)_[A-Za-z0-9]{24,}$/.test(key);
};

const stripe = isStripeConfigured() ? new Stripe(config.stripe.secretKey) : null;

const createConnectAccount = async (email) => {
  if (!stripe) throw new Error('Stripe not configured');
  return stripe.accounts.create({
    type: 'express',
    email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
  });
};

const createAccountLink = async (accountId) => {
  if (!stripe) throw new Error('Stripe not configured');
  return stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${config.clientUrl}/organizer/stripe/refresh`,
    return_url: `${config.clientUrl}/organizer/stripe/complete`,
    type: 'account_onboarding',
  });
};

const createCheckoutSession = async ({
  booking,
  event,
  organizerStripeAccountId,
  lineItems,
  successUrl,
  cancelUrl,
}) => {
  if (!stripe) throw new Error('Stripe not configured');

  const platformFee = Math.round(booking.total * (config.stripe.platformFeePercent / 100) * 100);

  const sessionParams = {
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: lineItems,
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      bookingId: booking.id,
      eventId: event.id,
      userId: booking.userId,
    },
  };

  if (organizerStripeAccountId) {
    sessionParams.payment_intent_data = {
      application_fee_amount: platformFee,
      transfer_data: { destination: organizerStripeAccountId },
    };
  }

  return stripe.checkout.sessions.create(sessionParams);
};

const createRefund = async (paymentIntentId, amount) => {
  if (!stripe) throw new Error('Stripe not configured');
  return stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: Math.round(amount * 100),
  });
};

const constructWebhookEvent = (payload, signature) => {
  if (!stripe) throw new Error('Stripe not configured');
  return stripe.webhooks.constructEvent(payload, signature, config.stripe.webhookSecret);
};

module.exports = {
  stripe,
  createConnectAccount,
  createAccountLink,
  createCheckoutSession,
  createRefund,
  constructWebhookEvent,
};
