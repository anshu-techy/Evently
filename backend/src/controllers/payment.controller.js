const prisma = require('../config/database');
const { fulfillBooking } = require('./booking.controller');
const { constructWebhookEvent } = require('../services/stripe.service');

const handleWebhook = async (req, res, next) => {
  try {
    const sig = req.headers['stripe-signature'];
    const event = constructWebhookEvent(req.body, sig);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const booking = await prisma.booking.findFirst({
          where: { stripeSessionId: session.id },
        });
        if (booking && booking.status === 'PENDING') {
          await prisma.booking.update({
            where: { id: booking.id },
            data: { stripePaymentId: session.payment_intent },
          });
          await fulfillBooking(booking.id);
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        const pi = event.data.object;
        await prisma.booking.updateMany({
          where: { stripePaymentId: pi.id },
          data: { status: 'CANCELLED' },
        });
        break;
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
};

const getPaymentHistory = async (req, res, next) => {
  try {
    const where = req.user.role === 'ADMIN'
      ? {}
      : req.user.role === 'ORGANIZER'
        ? { booking: { event: { organizerId: req.user.id } } }
        : { booking: { userId: req.user.id } };

    const payments = await prisma.payment.findMany({
      where,
      include: {
        booking: {
          include: {
            event: { select: { title: true } },
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, payments });
  } catch (err) {
    next(err);
  }
};

module.exports = { handleWebhook, getPaymentHistory };
