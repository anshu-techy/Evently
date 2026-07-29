const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { calculateBookingTotal } = require('../services/pricing.service');
const { generateBookingNumber } = require('../utils/helpers');
const { createCheckoutSession, isStripeConfigured } = require('../services/stripe.service');
const { createTicketRecord } = require('../services/qr.service');
const { sendEmail, emailTemplates } = require('../services/email.service');
const { sendSMS, smsTemplates } = require('../services/sms.service');
const { promoteNextWaitlistUser } = require('../services/waitlist.service');
const config = require('../config');
const logActivity = require('../utils/activityLogger');

const RESERVE_MINUTES = 15;

const createBooking = async (req, res, next) => {
  try {
    const { eventId, items, promoCode, seatIds } = req.body;

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { ticketTypes: true, organizer: true },
    });
    if (!event) throw new AppError('Event not found', 404);
    if (event.status !== 'PUBLISHED') throw new AppError('Event not available', 400);

    let promo = null;
    if (promoCode) {
      promo = await prisma.promoCode.findFirst({
        where: {
          code: promoCode.toUpperCase(),
          isActive: true,
          validFrom: { lte: new Date() },
          validUntil: { gte: new Date() },
          OR: [{ eventId }, { eventId: null }],
        },
      });
      if (!promo) throw new AppError('Invalid promo code', 400);
      if (promo.maxUses && promo.usedCount >= promo.maxUses) {
        throw new AppError('Promo code expired', 400);
      }
    }

    const pricing = calculateBookingTotal({ items, event, promoCode: promo });
    const expiresAt = new Date(Date.now() + RESERVE_MINUTES * 60 * 1000);

    const booking = await prisma.$transaction(async (tx) => {
      if (seatIds?.length) {
        const seats = await tx.$queryRaw`
          SELECT id, status FROM "Seat"
          WHERE id = ANY(${seatIds}::uuid[])
          FOR UPDATE
        `;

        const unavailable = seats.filter((s) => s.status !== 'AVAILABLE');
        if (unavailable.length) throw new AppError('Some seats are no longer available', 409);

        await tx.seat.updateMany({
          where: { id: { in: seatIds } },
          data: { status: 'RESERVED', reservedUntil: expiresAt, reservedBy: req.user.id },
        });
      }

      for (const item of items) {
        const tt = event.ticketTypes.find((t) => t.id === item.ticketTypeId);
        if (!tt) throw new AppError('Invalid ticket type', 400);
        if (tt.soldCount + item.quantity > tt.quantity) {
          throw new AppError(`${tt.name} tickets sold out`, 400);
        }
      }

      const newBooking = await tx.booking.create({
        data: {
          bookingNumber: generateBookingNumber(),
          userId: req.user.id,
          eventId,
          promoCodeId: promo?.id,
          status: event.isFree ? 'CONFIRMED' : 'PENDING',
          subtotal: pricing.subtotal,
          discount: pricing.discount,
          groupDiscount: pricing.groupDiscount,
          dynamicPricing: pricing.dynamicPricing,
          total: event.isFree ? 0 : pricing.total,
          ticketCount: pricing.ticketCount,
          expiresAt: event.isFree ? null : expiresAt,
          items: {
            create: items.map((item) => {
              const tt = event.ticketTypes.find((t) => t.id === item.ticketTypeId);
              return {
                ticketTypeId: item.ticketTypeId,
                quantity: item.quantity,
                unitPrice: tt.price,
                totalPrice: tt.price * item.quantity,
              };
            }),
          },
        },
        include: { items: true, event: true },
      });

      return newBooking;
    });

    if (event.isFree || booking.total === 0) {
      await fulfillBooking(booking.id, req.io);
      const full = await getBookingDetails(booking.id);
      return res.status(201).json({ success: true, booking: full, free: true });
    }

    const lineItems = booking.items.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: `${event.title} - Ticket`,
          description: `Booking ${booking.bookingNumber}`,
        },
        unit_amount: Math.round((booking.total / booking.ticketCount) * 100),
      },
      quantity: item.quantity,
    }));

    const session = await createCheckoutSession({
      booking,
      event,
      organizerStripeAccountId: event.organizer.stripeAccountId,
      lineItems,
      successUrl: `${config.clientUrl}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${config.clientUrl}/events/${event.slug}/book?cancelled=true`,
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: { stripeSessionId: session.id },
    });

    res.status(201).json({ success: true, booking, checkoutUrl: session.url });
  } catch (err) {
    next(err);
  }
};

const fulfillBooking = async (bookingId, io) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      items: true,
      event: { include: { venue: true } },
      user: true,
    },
  });

  await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'CONFIRMED' },
    });

    await tx.payment.create({
      data: {
        bookingId,
        amount: booking.total,
        platformFee: booking.total * (config.stripe.platformFeePercent / 100),
        organizerPayout: booking.total * (1 - config.stripe.platformFeePercent / 100),
        status: 'COMPLETED',
        stripePaymentIntentId: booking.stripePaymentId,
      },
    });

    for (const item of booking.items) {
      await tx.ticketType.update({
        where: { id: item.ticketTypeId },
        data: { soldCount: { increment: item.quantity } },
      });

      for (let i = 0; i < item.quantity; i++) {
        await createTicketRecord(tx, {
          bookingId,
          ticketTypeId: item.ticketTypeId,
          userId: booking.userId,
          eventId: booking.eventId,
        });
      }
    }

    if (booking.promoCodeId) {
      await tx.promoCode.update({
        where: { id: booking.promoCodeId },
        data: { usedCount: { increment: 1 } },
      });
    }
  });

  const tickets = await prisma.ticket.findMany({ where: { bookingId } });
  const template = emailTemplates.ticketConfirmation(
    booking.user.firstName,
    booking.event,
    booking,
    tickets
  );
  await sendEmail({ to: booking.user.email, ...template });

  if (booking.user.phone) {
    await sendSMS(
      booking.user.phone,
      smsTemplates.bookingConfirmation(booking.event.title, booking.ticketCount)
    );
  }

  if (io) {
    io.to(`event:${booking.eventId}`).emit('booking:confirmed', { bookingId });
  }
};

const getBookingDetails = async (bookingId) => {
  return prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      event: { include: { venue: true } },
      items: { include: { ticketType: true } },
      tickets: { include: { ticketType: true, seat: true } },
      payment: true,
    },
  });
};

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id, status: 'CONFIRMED' },
      include: {
        event: { include: { venue: true } },
        tickets: { include: { ticketType: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, bookings });
  } catch (err) {
    next(err);
  }
};

const getBooking = async (req, res, next) => {
  try {
    const booking = await prisma.booking.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        event: { include: { venue: true } },
        items: { include: { ticketType: true } },
        tickets: { include: { ticketType: true, seat: true } },
        payment: true,
      },
    });
    if (!booking) throw new AppError('Booking not found', 404);
    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

const validatePromoCode = async (req, res, next) => {
  try {
    const { code, eventId } = req.body;
    const promo = await prisma.promoCode.findFirst({
      where: {
        code: code.toUpperCase(),
        isActive: true,
        validFrom: { lte: new Date() },
        validUntil: { gte: new Date() },
        OR: [{ eventId }, { eventId: null }],
      },
    });
    if (!promo) throw new AppError('Invalid promo code', 400);
    res.json({ success: true, promoCode: promo });
  } catch (err) {
    next(err);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await prisma.booking.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { tickets: { include: { seat: true } }, payment: true },
    });

    if (!booking) throw new AppError('Booking not found', 404);
    if (booking.status === 'CANCELLED') throw new AppError('Booking already cancelled', 400);
    if (booking.status === 'CONFIRMED' && booking.tickets.some((t) => t.isCheckedIn)) {
      throw new AppError('Cannot cancel booking with checked-in tickets', 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CANCELLED' },
      });

      const seatIds = booking.tickets.filter((t) => t.seatId).map((t) => t.seatId);
      if (seatIds.length) {
        await tx.seat.updateMany({
          where: { id: { in: seatIds } },
          data: { status: 'AVAILABLE', reservedBy: null, reservedUntil: null },
        });
      }

      for (const item of await tx.bookingItem.findMany({ where: { bookingId: booking.id } })) {
        await tx.ticketType.update({
          where: { id: item.ticketTypeId },
          data: { soldCount: { decrement: item.quantity } },
        });
      }
    });

    await promoteNextWaitlistUser(booking.eventId, req.io);

    res.json({ success: true, message: 'Booking cancelled' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBooking,
  fulfillBooking,
  getMyBookings,
  getBooking,
  validatePromoCode,
  getBookingDetails,
  cancelBooking,
};
