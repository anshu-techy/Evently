const prisma = require('../config/db');
const AppError = require('../utils/AppError');

// Placeholder booking creation.
// Next iteration will implement:
// - row-level locking (SELECT ... FOR UPDATE)
// - seat reservedUntil + automatic release
// - promo code + dynamic pricing
async function createBooking(req, res, next) {
  try {
    const { eventId, ticketTypeId, quantity, seatIds } = req.body;
    const userId = req.user.id;

    if (!Array.isArray(seatIds) || seatIds.length !== quantity) {
      throw new AppError('seatIds must be provided with length matching quantity', 400);
    }

    const holdMinutes = 10;
    const reservedUntil = new Date(Date.now() + holdMinutes * 60 * 1000);

    const booking = await prisma.$transaction(async (tx) => {
      const ticketType = await tx.ticketType.findUnique({ where: { id: ticketTypeId } });
      if (!ticketType) throw new AppError('Ticket type not found', 404);
      if (ticketType.eventId !== eventId) throw new AppError('Ticket type does not belong to event', 400);

      const seats = await tx.$queryRaw`
        SELECT *
        FROM "Seat"
        WHERE "id" = ANY(${seatIds}::uuid[])
        AND "eventId" = ${eventId}
        FOR UPDATE
      `;

      if (!seats || seats.length !== quantity) {
        throw new AppError('One or more seats are invalid for this event', 400);
      }

      const unavailable = seats.filter((s) => s.status !== 'AVAILABLE');
      if (unavailable.length) {
        throw new AppError('One or more seats are not available', 409);
      }

      const remaining = ticketType.quantity - ticketType.soldCount;
      if (remaining < quantity) throw new AppError('Not enough tickets available', 409);

      const subtotal = ticketType.price * quantity;

      const booking = await tx.booking.create({
        data: {
          bookingNumber: `BKG-${Date.now()}`,
          userId,
          eventId,
          status: 'PENDING',
          subtotal,
          discount: 0,
          groupDiscount: 0,
          dynamicPricing: 0,
          total: subtotal,
          ticketCount: quantity,
          expiresAt: reservedUntil,
        },
      });

      await tx.bookingItem.create({
        data: {
          bookingId: booking.id,
          ticketTypeId,
          quantity,
          unitPrice: ticketType.price,
          totalPrice: subtotal,
        },
      });

      await tx.seat.updateMany({
        where: {
          id: { in: seatIds },
          eventId,
          status: 'AVAILABLE',
        },
        data: {
          status: 'RESERVED',
          reservedBy: userId,
          reservedUntil,
        },
      });

      await tx.ticket.createMany({
        data: seatIds.map((seatId, idx) => ({
          ticketNumber: `TCK-${Date.now()}-${idx}-${seatId.slice(0, 6)}`,
          bookingId: booking.id,
          ticketTypeId,
          seatId,
          qrToken: '',
          qrCodeData: '',
        })),
      });

      await tx.ticketType.update({
        where: { id: ticketTypeId },
        data: { soldCount: ticketType.soldCount + quantity },
      });

      return booking;
    });

    return res.status(201).json({ success: true, bookingId: booking.id, expiresAt: booking.expiresAt });
  } catch (err) {
    return next(err);
  }
}

async function listBookings(req, res, next) {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id },
      include: { payment: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return res.json({ success: true, bookings });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createBooking,
  listBookings,
};

