const prisma = require('../config/db');
const AppError = require('../utils/AppError');
const { encryptPayload, decryptPayload } = require('../services/qr.service');

// Generates encrypted QR token for a ticket.
async function generateQrForTicket(req, res, next) {
  try {
    const { ticketId } = req.body;

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { booking: true },
    });

    if (!ticket) throw new AppError('Ticket not found', 404);
    if (ticket.booking.userId !== req.user.id) throw new AppError('Forbidden', 403);

    const payload = {
      ticketId: ticket.id,
      bookingId: ticket.bookingId,
      eventId: ticket.booking.eventId,
      userId: ticket.booking.userId,
      uniqueToken: ticket.qrToken,
    };

    const encrypted = encryptPayload(payload);

    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { qrCodeData: encrypted },
    });

    return res.json({ success: true, qr: encrypted });
  } catch (err) {
    return next(err);
  }
}

async function scanQr(req, res, next) {
  try {
    const { qrToken } = req.body;

    const payload = decryptPayload(qrToken);

    // Validate ticket exists
    const ticket = await prisma.ticket.findUnique({ where: { id: payload.ticketId } });
    if (!ticket) return res.json({ success: false, message: 'Invalid Ticket', code: 'INVALID' });

    // Validate uniqueness token matches stored token
    if (ticket.qrToken !== payload.uniqueToken) {
      return res.json({ success: false, message: 'Invalid Ticket', code: 'INVALID' });
    }

    // Payment success check
    const booking = await prisma.booking.findUnique({ where: { id: ticket.bookingId }, include: { event: true, payment: true } });
    if (!booking || booking.status !== 'CONFIRMED' || !booking.payment || booking.payment.status !== 'COMPLETED') {
      return res.json({ success: false, message: 'Invalid Ticket', code: 'INVALID' });
    }

    // Event not already checked-in
    const already = await prisma.checkIn.findUnique({ where: { ticketId: ticket.id } });
    if (already) {
      return res.json({ success: true, entry: 'ALREADY_CHECKED_IN', checkedInAt: already.checkedAt });
    }

    // Event date validation
    // (Simple check: ticket valid if booking event startDate is in the past or equal.)
    if (booking.event.startDate > new Date()) {
      return res.json({ success: false, message: 'Invalid Ticket', code: 'NOT_YET' });
    }

    // Record check-in idempotently
    await prisma.checkIn.create({
      data: {
        ticketId: ticket.id,
        checkedById: req.user.id,
        location: req.body.location || null,
      },
    });

    return res.json({ success: true, entry: 'ENTRY_ALLOWED' });
  } catch (err) {
    if (err.message && err.message.includes('Invalid QR token')) {
      return res.json({ success: false, message: 'Invalid Ticket', code: 'INVALID' });
    }
    return next(err);
  }
}

module.exports = {
  generateQrForTicket,
  scanQr,
};

