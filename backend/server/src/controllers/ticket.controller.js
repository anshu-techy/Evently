const prisma = require('../config/db');

async function listMyTickets(req, res, next) {
  try {
    const tickets = await prisma.ticket.findMany({
      where: {
        booking: { userId: req.user.id },
      },
      include: {
        booking: true,
        ticketType: true,
        seat: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return res.json({ success: true, tickets });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listMyTickets };

