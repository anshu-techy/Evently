const prisma = require('../config/db');

async function createEvent(req, res, next) {
  try {
    const organizerId = req.user.id;

    const { title, slug, description, category, startDate, endDate, startTime, endTime, capacity } = req.body;

    const event = await prisma.event.create({
      data: {
        title,
        slug,
        description,
        category,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        startTime: startTime || '00:00',
        endTime: endTime || null,
        capacity,
        organizerId,
        venueId: null, // TODO: wire venue management next
      },
    });

    return res.status(201).json({ success: true, event });
  } catch (err) {
    return next(err);
  }
}

async function listEvents(req, res, next) {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};

    const events = await prisma.event.findMany({
      where,
      include: { organizer: { select: { id: true, firstName: true, lastName: true } }, venue: true },
      orderBy: { startDate: 'asc' },
    });

    return res.json({ success: true, events });
  } catch (err) {
    return next(err);
  }
}

async function getEventById(req, res, next) {
  try {
    const { id } = req.params;
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        organizer: { select: { id: true, firstName: true, lastName: true } },
        venue: true,
        ticketTypes: true,
        images: true,
        faqs: true,
      },
    });

    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    return res.json({ success: true, event });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const { id } = req.params;
    const data = req.body;

    const event = await prisma.event.update({
      where: { id },
      data: {
        ...(data.title ? { title: data.title } : {}),
        ...(data.description ? { description: data.description } : {}),
        ...(data.category ? { category: data.category } : {}),
      },
    });

    return res.json({ success: true, event });
  } catch (err) {
    return next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;
    await prisma.event.delete({ where: { id } });
    return res.json({ success: true, message: 'Event deleted' });
  } catch (err) {
    return next(err);
  }
}

async function publishEvent(req, res, next) {
  try {
    const { id } = req.params;
    const event = await prisma.event.update({ where: { id }, data: { status: 'PUBLISHED' } });
    return res.json({ success: true, event });
  } catch (err) {
    return next(err);
  }
}

async function cancelEvent(req, res, next) {
  try {
    const { id } = req.params;
    const event = await prisma.event.update({ where: { id }, data: { status: 'CANCELLED' } });
    return res.json({ success: true, event });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createEvent,
  listEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  publishEvent,
  cancelEvent,
};

