const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const { encryptQRData, generateTicketNumber } = require('../utils/helpers');

const generateTicketQR = async (ticketData) => {
  const qrToken = uuidv4();
  const payload = {
    ticketId: ticketData.ticketId,
    bookingId: ticketData.bookingId,
    eventId: ticketData.eventId,
    userId: ticketData.userId,
    token: qrToken,
    issuedAt: new Date().toISOString(),
  };

  const encrypted = encryptQRData(payload);
  await QRCode.toDataURL(encrypted, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 300,
    color: { dark: '#1e1b4b', light: '#ffffff' },
  });

  return { qrToken, encrypted };
};

const createTicketRecord = async (tx, { bookingId, ticketTypeId, seatId, userId, eventId }) => {
  const ticketNumber = generateTicketNumber();
  const ticketId = uuidv4();

  const { qrToken, encrypted } = await generateTicketQR({
    ticketId,
    bookingId,
    eventId,
    userId,
  });

  const ticket = await tx.ticket.create({
    data: {
      id: ticketId,
      ticketNumber,
      bookingId,
      ticketTypeId,
      seatId,
      qrToken,
      qrCodeData: encrypted,
    },
  });

  await tx.qRCode.create({
    data: {
      ticketId: ticket.id,
      token: qrToken,
      signedPayload: encrypted,
      expiresAt: null,
    },
  });

  return ticket;
};

module.exports = { generateTicketQR, createTicketRecord };
