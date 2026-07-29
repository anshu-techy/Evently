const prisma = require('../config/db');
const AppError = require('../utils/AppError');
const stripe = require('../config/stripe');
const config = require('../config');

// Create Stripe Checkout session.
// NOTE: This is still a placeholder for full Stripe Connect multi-organizer split.
async function createPayment(req, res, next) {
  try {
    const { bookingId } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) throw new AppError('Booking not found', 404);
    if (booking.userId !== req.user.id) throw new AppError('Forbidden', 403);

    const currency = 'usd';
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency,
            product_data: { name: `Event Ticket - ${booking.bookingNumber}` },
            unit_amount: Math.round(booking.total * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${config.clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${config.clientUrl}/payment/cancel`,
      metadata: { bookingId: booking.id },
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: { stripeSessionId: session.id },
    });

    return res.json({ success: true, url: session.url });
  } catch (err) {
    return next(err);
  }
}

// Stripe webhook endpoint for payment success.
async function handleWebhook(req, res, next) {
  try {
    const sig = req.headers['stripe-signature'];
    const event = stripe.webhooks.constructEvent(req.body, sig, config.stripe.webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const bookingId = session.metadata.bookingId;

      const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
      if (!booking) throw new AppError('Booking not found for webhook', 404);

      await prisma.payment.upsert({
        where: { bookingId },
        update: {
          status: 'COMPLETED',
          stripeChargeId: session.payment_intent || null,
        },
        create: {
          bookingId,
          amount: booking.total,
          currency: 'usd',
          status: 'COMPLETED',
          stripeChargeId: session.payment_intent || null,
        },
      });

      await prisma.booking.update({
        where: { id: bookingId },
        data: { status: 'CONFIRMED', stripePaymentId: session.payment_intent || null },
      });
    }

    return res.json({ success: true });
  } catch (err) {
    return next(new AppError('Webhook error', 400));
  }
}

module.exports = {
  createPayment,
  handleWebhook,
};

