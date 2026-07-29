const prisma = require('../config/database');
const AppError = require('../utils/AppError');

const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};

    if (role) where.role = role;
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, email: true, firstName: true, lastName: true,
          role: true, isVerified: true, isOrganizerVerified: true, createdAt: true,
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ success: true, users, pagination: { page: parseInt(page), total } });
  } catch (err) {
    next(err);
  }
};

const verifyOrganizer = async (req, res, next) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isOrganizerVerified: true, role: 'ORGANIZER' },
    });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

const getAllEvents = async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      include: {
        venue: true,
        organizer: { select: { firstName: true, lastName: true, email: true } },
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, events });
  } catch (err) {
    next(err);
  }
};

const getPlatformRevenue = async (req, res, next) => {
  try {
    const [revenue, fees, refunds] = await Promise.all([
      prisma.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true, platformFee: true, organizerPayout: true },
      }),
      prisma.payment.aggregate({
        _sum: { platformFee: true },
      }),
      prisma.refund.aggregate({
        where: { status: 'PROCESSED' },
        _sum: { amount: true },
        _count: { id: true },
      }),
    ]);

    res.json({
      success: true,
      revenue: {
        total: revenue._sum.amount || 0,
        platformFees: fees._sum.platformFee || 0,
        organizerPayouts: revenue._sum.organizerPayout || 0,
        refunds: refunds._sum.amount || 0,
        refundCount: refunds._count.id || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role },
    });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUsers,
  verifyOrganizer,
  getAllEvents,
  getPlatformRevenue,
  updateUserRole,
};
