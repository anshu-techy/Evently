const prisma = require('../config/db');

async function getAnalytics(req, res, next) {
  try {
    const start = new Date();
    start.setDate(start.getDate() - 30);

    const revenue = await prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: 'COMPLETED', booking: { event: { startDate: { gte: start } } } },
    });

    const ticketSales = await prisma.booking.aggregate({
      _sum: { ticketCount: true },
      where: { status: 'CONFIRMED', createdAt: { gte: start } },
    });

    const attendance = await prisma.checkIn.count({
      where: { checkedAt: { gte: start } },
    });

    return res.json({
      success: true,
      analytics: {
        revenue: revenue._sum.amount || 0,
        ticketSales: ticketSales._sum.ticketCount || 0,
        attendance,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAnalytics };

