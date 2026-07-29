const prisma = require('../config/database');
const { joinWaitlist } = require('../services/waitlist.service');

const join = async (req, res, next) => {
  try {
    const { eventId } = req.body;
    const entry = await joinWaitlist(eventId, req.user.id);
    res.status(201).json({ success: true, waitlist: entry });
  } catch (err) {
    next(err);
  }
};

const getWaitlist = async (req, res, next) => {
  try {
    const waitlist = await prisma.waitlist.findMany({
      where: { eventId: req.params.eventId, isActive: true },
      include: { user: { select: { firstName: true, lastName: true, email: true } } },
      orderBy: { position: 'asc' },
    });
    res.json({ success: true, waitlist });
  } catch (err) {
    next(err);
  }
};

const getMyWaitlist = async (req, res, next) => {
  try {
    const entries = await prisma.waitlist.findMany({
      where: { userId: req.user.id, isActive: true },
      include: { event: { include: { venue: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, waitlist: entries });
  } catch (err) {
    next(err);
  }
};

module.exports = { join, getWaitlist, getMyWaitlist };
