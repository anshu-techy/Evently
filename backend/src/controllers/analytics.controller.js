const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { createConnectAccount, createAccountLink } = require('../services/stripe.service');

const getDashboard = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const isOrganizer = req.user.role === 'ORGANIZER';

    const eventFilter = isAdmin ? {} : isOrganizer ? { organizerId: req.user.id } : {};

    const [
      totalRevenue,
      ticketSales,
      totalEvents,
      totalUsers,
      recentBookings,
      refundStats,
    ] = await Promise.all([
      prisma.payment.aggregate({
        where: { status: 'COMPLETED', booking: { event: eventFilter } },
        _sum: { amount: true },
      }),
      prisma.ticket.count({
        where: { booking: { status: 'CONFIRMED', event: eventFilter } },
      }),
      prisma.event.count({ where: eventFilter }),
      isAdmin ? prisma.user.count() : Promise.resolve(0),
      prisma.booking.findMany({
        where: { status: 'CONFIRMED', event: eventFilter },
        include: {
          user: { select: { firstName: true, lastName: true } },
          event: { select: { title: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.refund.groupBy({
        by: ['status'],
        where: { booking: { event: eventFilter } },
        _count: { status: true },
        _sum: { amount: true },
      }),
    ]);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailySales = await prisma.booking.groupBy({
      by: ['createdAt'],
      where: {
        status: 'CONFIRMED',
        createdAt: { gte: thirtyDaysAgo },
        event: eventFilter,
      },
      _sum: { total: true },
      _count: { id: true },
    });

    const salesByDay = {};
    dailySales.forEach((d) => {
      const day = d.createdAt.toISOString().split('T')[0];
      salesByDay[day] = (salesByDay[day] || 0) + (d._sum.total || 0);
    });

    const revenueByTier = await prisma.bookingItem.groupBy({
      by: ['ticketTypeId'],
      where: { booking: { status: 'CONFIRMED', event: eventFilter } },
      _sum: { totalPrice: true },
    });

    const ticketTypes = await prisma.ticketType.findMany({
      where: { event: eventFilter },
      select: { id: true, name: true },
    });

    const tierRevenue = revenueByTier.map((r) => ({
      name: ticketTypes.find((t) => t.id === r.ticketTypeId)?.name || 'Unknown',
      revenue: r._sum.totalPrice || 0,
    }));

    const checkIns = await prisma.checkIn.count({
      where: { ticket: { booking: { event: eventFilter } } },
    });

    const attendanceRate = ticketSales > 0 ? Math.round((checkIns / ticketSales) * 100) : 0;

    res.json({
      success: true,
      analytics: {
        totalRevenue: totalRevenue._sum.amount || 0,
        ticketSales,
        totalEvents,
        totalUsers,
        attendanceRate,
        checkIns,
        recentBookings,
        refundStats,
        salesByDay,
        tierRevenue,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getEventAnalytics = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;

    const [event, bookings, checkIns, waitlistCount] = await Promise.all([
      prisma.event.findUnique({
        where: { id: eventId },
        include: { ticketTypes: true },
      }),
      prisma.booking.findMany({
        where: { eventId, status: 'CONFIRMED' },
        select: { total: true, createdAt: true, ticketCount: true },
      }),
      prisma.checkIn.findMany({
        where: { ticket: { booking: { eventId } } },
        select: { checkedAt: true },
      }),
      prisma.waitlist.count({ where: { eventId, isActive: true } }),
    ]);

    if (!event) throw new AppError('Event not found', 404);

    const totalRevenue = bookings.reduce((s, b) => s + b.total, 0);
    const totalTickets = bookings.reduce((s, b) => s + b.ticketCount, 0);
    const conversionRate = event.capacity > 0
      ? Math.round((totalTickets / event.capacity) * 100)
      : 0;

    const checkInHeatmap = {};
    checkIns.forEach((c) => {
      const hour = new Date(c.checkedAt).getHours();
      checkInHeatmap[hour] = (checkInHeatmap[hour] || 0) + 1;
    });

    res.json({
      success: true,
      analytics: {
        event: { title: event.title, capacity: event.capacity },
        totalRevenue,
        totalTickets,
        conversionRate,
        waitlistCount,
        ticketTypes: event.ticketTypes.map((tt) => ({
          name: tt.name,
          sold: tt.soldCount,
          total: tt.quantity,
          revenue: tt.soldCount * tt.price,
        })),
        checkInHeatmap,
        dailySales: bookings.reduce((acc, b) => {
          const day = b.createdAt.toISOString().split('T')[0];
          acc[day] = (acc[day] || 0) + b.total;
          return acc;
        }, {}),
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboard, getEventAnalytics };
