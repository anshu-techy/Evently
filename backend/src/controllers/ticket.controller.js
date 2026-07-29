const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { validateQRCode, generateTicketPDF } = require('../services/ticket.service');
const { sendSMS, smsTemplates } = require('../services/sms.service');

const getSeats = async (req, res, next) => {
  try {
    const seats = await prisma.seat.findMany({
      where: { eventId: req.params.eventId },
      orderBy: [{ row: 'asc' }, { number: 'asc' }],
    });
    res.json({ success: true, seats });
  } catch (err) {
    next(err);
  }
};

const createSeatMap = async (req, res, next) => {
  try {
    const { eventId, rows, cols, svgData, seats } = req.body;

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || (event.organizerId !== req.user.id && req.user.role !== 'ADMIN')) {
      throw new AppError('Not authorized', 403);
    }

    await prisma.seatMapConfig.upsert({
      where: { eventId },
      create: { eventId, rows, cols, svgData },
      update: { rows, cols, svgData },
    });

    if (seats?.length) {
      await prisma.seat.deleteMany({ where: { eventId } });
      await prisma.seat.createMany({
        data: seats.map((s) => ({
          eventId,
          row: s.row,
          number: s.number,
          section: s.section,
          x: s.x,
          y: s.y,
          status: s.status || 'AVAILABLE',
        })),
      });
    }

    const allSeats = await prisma.seat.findMany({ where: { eventId } });
    req.io?.to(`event:${eventId}`).emit('seats:updated', allSeats);

    res.json({ success: true, seats: allSeats });
  } catch (err) {
    next(err);
  }
};

const reserveSeats = async (req, res, next) => {
  try {
    const { seatIds } = req.body;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      const seats = await tx.$queryRaw`
        SELECT id, status FROM "Seat"
        WHERE id = ANY(${seatIds}::uuid[])
        FOR UPDATE
      `;

      const unavailable = seats.filter(
        (s) => s.status !== 'AVAILABLE' && !(s.status === 'RESERVED' && s.reservedBy === req.user.id)
      );
      if (unavailable.length) throw new AppError('Seats unavailable', 409);

      await tx.seat.updateMany({
        where: { id: { in: seatIds } },
        data: { status: 'RESERVED', reservedUntil: expiresAt, reservedBy: req.user.id },
      });

      return tx.seat.findMany({ where: { id: { in: seatIds } } });
    });

    req.io?.to(`event:${req.params.eventId}`).emit('seats:reserved', result);
    res.json({ success: true, seats: result, expiresAt });
  } catch (err) {
    next(err);
  }
};

const releaseSeats = async (req, res, next) => {
  try {
    const { seatIds } = req.body;
    await prisma.seat.updateMany({
      where: { id: { in: seatIds }, reservedBy: req.user.id },
      data: { status: 'AVAILABLE', reservedUntil: null, reservedBy: null },
    });

    req.io?.to(`event:${req.params.eventId}`).emit('seats:released', seatIds);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

const scanQR = async (req, res, next) => {
  try {
    const { qrData } = req.body;
    const result = await validateQRCode(qrData, req.user.id);

    if (result.valid && result.ticket) {
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      if (user?.phone) {
        await sendSMS(user.phone, smsTemplates.checkInConfirmation(result.ticket.eventTitle));
      }
    }

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

const downloadTicketPDF = async (req, res, next) => {
  try {
    const pdf = await generateTicketPDF(req.params.ticketId, req.user.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ticket-${req.params.ticketId}.pdf`);
    res.send(pdf);
  } catch (err) {
    next(err);
  }
};

const getWallet = async (req, res, next) => {
  try {
    const tickets = await prisma.ticket.findMany({
      where: { booking: { userId: req.user.id, status: 'CONFIRMED' } },
      include: {
        ticketType: true,
        seat: true,
        booking: {
          include: { event: { include: { venue: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, tickets });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSeats,
  createSeatMap,
  reserveSeats,
  releaseSeats,
  scanQR,
  downloadTicketPDF,
  getWallet,
};
