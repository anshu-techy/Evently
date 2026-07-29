const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { validateQRCode, generateTicketPDF } = require('../services/ticket.service');
const { sendSMS, smsTemplates } = require('../services/sms.service');

const scanTicket = async (req, res, next) => {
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

const getTicketQR = async (req, res, next) => {
  try {
    const ticket = await prisma.ticket.findFirst({
      where: {
        id: req.params.ticketId,
        booking: { userId: req.user.id, status: 'CONFIRMED' },
      },
      include: { qrCode: true },
    });

    if (!ticket) throw new AppError('Ticket not found', 404);

    res.json({
      success: true,
      qr: {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        token: ticket.qrToken,
        qrCodeData: ticket.qrCodeData,
      },
    });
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

const getCheckInStats = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const [totalTickets, checkedIn, hourlyCheckIns] = await Promise.all([
      prisma.ticket.count({
        where: { booking: { eventId, status: 'CONFIRMED' } },
      }),
      prisma.checkIn.count({
        where: { ticket: { booking: { eventId } } },
      }),
      prisma.checkIn.findMany({
        where: { ticket: { booking: { eventId } } },
        select: { checkedAt: true },
      }),
    ]);

    const hourly = {};
    hourlyCheckIns.forEach((c) => {
      const hour = new Date(c.checkedAt).getHours();
      hourly[hour] = (hourly[hour] || 0) + 1;
    });

    res.json({
      success: true,
      stats: {
        totalTickets,
        checkedIn,
        pending: totalTickets - checkedIn,
        attendanceRate: totalTickets > 0 ? Math.round((checkedIn / totalTickets) * 100) : 0,
        hourlyCheckIns: hourly,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { scanTicket, getTicketQR, downloadTicketPDF, getCheckInStats };
