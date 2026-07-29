const PDFDocument = require('pdfkit');
const prisma = require('../config/database');
const { decryptQRData } = require('../utils/helpers');
const AppError = require('../utils/AppError');

const generateTicketPDF = async (ticketId, userId) => {
  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, booking: { userId } },
    include: {
      booking: { include: { event: { include: { venue: true } } } },
      ticketType: true,
      seat: true,
    },
  });

  if (!ticket) throw new AppError('Ticket not found', 404);

  const event = ticket.booking.event;
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const chunks = [];

  doc.on('data', (chunk) => chunks.push(chunk));

  doc.fontSize(24).fillColor('#6366f1').text('EventHub Ticket', { align: 'center' });
  doc.moveDown();
  doc.fontSize(18).fillColor('#000').text(event.title, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(12).fillColor('#666').text(`${event.venue.name}, ${event.venue.city}`, { align: 'center' });
  doc.moveDown();
  doc.fontSize(14).fillColor('#000')
    .text(`Date: ${new Date(event.startDate).toLocaleDateString()}`)
    .text(`Time: ${event.startTime}`)
    .text(`Ticket: ${ticket.ticketType.name}`)
    .text(`Ticket #: ${ticket.ticketNumber}`);
  if (ticket.seat) {
    doc.text(`Seat: Row ${ticket.seat.row}, Seat ${ticket.seat.number}`);
  }
  doc.moveDown();
  doc.fontSize(10).fillColor('#999').text(`Booking: ${ticket.booking.bookingNumber}`, { align: 'center' });

  doc.end();

  return new Promise((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });
};

const validateQRCode = async (encryptedData, checkedById) => {
  let payload;
  try {
    payload = decryptQRData(encryptedData);
  } catch {
    return { valid: false, message: 'Invalid Ticket', code: 'INVALID' };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: payload.ticketId },
    include: {
      booking: { include: { payment: true, event: true } },
      checkIn: true,
    },
  });

  if (!ticket || ticket.qrToken !== payload.token) {
    return { valid: false, message: 'Invalid Ticket', code: 'INVALID' };
  }

  if (ticket.booking.status !== 'CONFIRMED') {
    return { valid: false, message: 'Booking not confirmed', code: 'UNCONFIRMED' };
  }

  if (ticket.booking.payment && ticket.booking.payment.status !== 'COMPLETED') {
    return { valid: false, message: 'Payment not completed', code: 'UNPAID' };
  }

  const eventStart = new Date(ticket.booking.event.startDate);
  const now = new Date();
  if (now < eventStart) {
    const hoursUntil = (eventStart - now) / (1000 * 60 * 60);
    if (hoursUntil > 24) {
      return { valid: false, message: 'Event has not started yet', code: 'TOO_EARLY' };
    }
  }

  if (ticket.isCheckedIn || ticket.checkIn) {
    return {
      valid: false,
      message: 'Already Checked In',
      code: 'CHECKED_IN',
      checkedInAt: ticket.checkedInAt,
    };
  }

  const eventEnd = new Date(ticket.booking.event.endDate);
  if (now > eventEnd) {
    return { valid: false, message: 'Event has ended', code: 'EXPIRED' };
  }

  await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: { isCheckedIn: true, checkedInAt: now },
    }),
    prisma.qRCode.updateMany({
      where: { ticketId: ticket.id },
      data: { isUsed: true, scannedAt: now },
    }),
    prisma.checkIn.create({
      data: { ticketId: ticket.id, checkedById },
    }),
  ]);

  return {
    valid: true,
    message: 'Entry Approved',
    code: 'APPROVED',
    ticket: {
      ticketNumber: ticket.ticketNumber,
      eventTitle: ticket.booking.event.title,
      checkedInAt: now,
    },
  };
};

module.exports = { generateTicketPDF, validateQRCode };
