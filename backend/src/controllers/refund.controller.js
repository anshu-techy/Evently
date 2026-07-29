const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { createRefund } = require('../services/stripe.service');
const { sendEmail, emailTemplates } = require('../services/email.service');
const { promoteNextWaitlistUser } = require('../services/waitlist.service');

const requestRefund = async (req, res, next) => {
  try {
    const { bookingId, reason } = req.body;

    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: req.user.id, status: 'CONFIRMED' },
      include: { event: true, payment: true, refunds: true },
    });

    if (!booking) throw new AppError('Booking not found', 404);
    if (booking.refunds.some((r) => r.status === 'PENDING' || r.status === 'APPROVED')) {
      throw new AppError('Refund already requested', 400);
    }

    const event = booking.event;
    const now = new Date();
    const eventStart = new Date(event.startDate);

    if (event.refundPolicy === 'NO_REFUND') {
      throw new AppError('This event has a no-refund policy', 400);
    }
    if (event.refundPolicy === 'HOURS_24_BEFORE') {
      const cutoff = new Date(eventStart.getTime() - 24 * 60 * 60 * 1000);
      if (now > cutoff) throw new AppError('Refund deadline passed (24 hours before event)', 400);
    }
    if (event.refundPolicy === 'DAYS_7_BEFORE') {
      const cutoff = new Date(eventStart.getTime() - 7 * 24 * 60 * 60 * 1000);
      if (now > cutoff) throw new AppError('Refund deadline passed (7 days before event)', 400);
    }

    const refund = await prisma.refund.create({
      data: {
        bookingId,
        userId: req.user.id,
        amount: booking.total,
        reason,
        status: 'PENDING',
      },
    });

    res.status(201).json({ success: true, refund });
  } catch (err) {
    next(err);
  }
};

const approveRefund = async (req, res, next) => {
  try {
    const refund = await prisma.refund.findUnique({
      where: { id: req.params.id },
      include: {
        booking: {
          include: {
            event: true,
            payment: true,
            tickets: { include: { seat: true } },
            user: true,
          },
        },
      },
    });

    if (!refund) throw new AppError('Refund not found', 404);
    if (refund.booking.event.organizerId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized', 403);
    }

    let stripeRefundId = null;
    if (refund.booking.payment?.stripePaymentIntentId) {
      const stripeRefund = await createRefund(
        refund.booking.payment.stripePaymentIntentId,
        refund.amount
      );
      stripeRefundId = stripeRefund.id;
    }

    await prisma.$transaction(async (tx) => {
      await tx.refund.update({
        where: { id: refund.id },
        data: { status: 'PROCESSED', processedAt: new Date(), stripeRefundId },
      });

      await tx.booking.update({
        where: { id: refund.bookingId },
        data: { status: 'CANCELLED' },
      });

      await tx.payment.update({
        where: { bookingId: refund.bookingId },
        data: { status: 'REFUNDED' },
      });

      for (const ticket of refund.booking.tickets) {
        if (ticket.seatId) {
          await tx.seat.update({
            where: { id: ticket.seatId },
            data: { status: 'AVAILABLE', reservedBy: null, reservedUntil: null },
          });
        }
        await tx.ticketType.update({
          where: { id: ticket.ticketTypeId },
          data: { soldCount: { decrement: 1 } },
        });
      }
    });

    const template = emailTemplates.refundConfirmation(
      refund.booking.user.firstName,
      refund.amount,
      refund.booking.event.title
    );
    await sendEmail({ to: refund.booking.user.email, ...template });

    await promoteNextWaitlistUser(refund.booking.eventId);

    res.json({ success: true, message: 'Refund processed' });
  } catch (err) {
    next(err);
  }
};

const rejectRefund = async (req, res, next) => {
  try {
    const refund = await prisma.refund.update({
      where: { id: req.params.id },
      data: { status: 'REJECTED' },
    });
    res.json({ success: true, refund });
  } catch (err) {
    next(err);
  }
};

const getRefundRequests = async (req, res, next) => {
  try {
    const where = req.user.role === 'ADMIN'
      ? {}
      : { booking: { event: { organizerId: req.user.id } } };

    const refunds = await prisma.refund.findMany({
      where,
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        booking: { include: { event: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, refunds });
  } catch (err) {
    next(err);
  }
};

module.exports = { requestRefund, approveRefund, rejectRefund, getRefundRequests };
