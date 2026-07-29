const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { slugify } = require('../utils/helpers');
const logActivity = require('../utils/activityLogger');

const eventInclude = {
  venue: true,
  organizer: { select: { id: true, firstName: true, lastName: true, avatar: true } },
  ticketTypes: true,
  images: { orderBy: { order: 'asc' } },
  faqs: { orderBy: { order: 'asc' } },
  _count: { select: { favorites: true, bookings: true } },
};

const getEvents = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      search,
      category,
      city,
      minPrice,
      maxPrice,
      date,
      isFree,
      status = 'PUBLISHED',
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = { status };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (category) where.category = category;
    if (city) where.venue = { city: { contains: city, mode: 'insensitive' } };
    if (date) {
      const start = new Date(date);
      const end = new Date(date);
      end.setDate(end.getDate() + 1);
      where.startDate = { gte: start, lt: end };
    }
    if (isFree === 'true') where.isFree = true;
    if (isFree === 'false') where.isFree = false;

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          venue: true,
          ticketTypes: { select: { price: true, quantity: true, soldCount: true } },
          organizer: { select: { firstName: true, lastName: true } },
        },
        orderBy: { startDate: 'asc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.event.count({ where }),
    ]);

    let filtered = events;
    if (minPrice || maxPrice) {
      filtered = events.filter((e) => {
        const prices = e.ticketTypes.map((t) => t.price);
        const min = prices.length ? Math.min(...prices) : 0;
        if (minPrice && min < parseFloat(minPrice)) return false;
        if (maxPrice && min > parseFloat(maxPrice)) return false;
        return true;
      });
    }

    res.json({
      success: true,
      events: filtered,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

const getEvent = async (req, res, next) => {
  try {
    const event = await prisma.event.findFirst({
      where: { OR: [{ id: req.params.id }, { slug: req.params.id }] },
      include: eventInclude,
    });
    if (!event) throw new AppError('Event not found', 404);

    const totalSold = event.ticketTypes.reduce((s, t) => s + t.soldCount, 0);
    const isSoldOut = totalSold >= event.capacity;

    res.json({ success: true, event: { ...event, isSoldOut, totalSold } });
  } catch (err) {
    next(err);
  }
};

const parseJsonField = (field) => {
  if (!field) return null;
  if (typeof field === 'object') return field;
  try {
    return JSON.parse(field);
  } catch {
    return null;
  }
};

const createEvent = async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (typeof data.ticketTypes === 'string') data.ticketTypes = parseJsonField(data.ticketTypes);
    if (typeof data.venue === 'string') data.venue = parseJsonField(data.venue);
    if (typeof data.faqs === 'string') data.faqs = parseJsonField(data.faqs);

    const slug = slugify(data.title);

    let venueId = data.venueId;
    if (!venueId && data.venue) {
      const venue = await prisma.venue.create({ data: data.venue });
      venueId = venue.id;
    }

    const event = await prisma.event.create({
      data: {
        title: data.title,
        slug,
        description: data.description,
        category: data.category,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        startTime: data.startTime,
        endTime: data.endTime,
        capacity: parseInt(data.capacity),
        refundPolicy: data.refundPolicy || 'DAYS_7_BEFORE',
        isFree: data.isFree || false,
        recurrence: data.recurrence || 'NONE',
        organizerId: req.user.id,
        venueId,
        bannerUrl: req.file ? `/uploads/${req.file.filename}` : data.bannerUrl,
      },
      include: eventInclude,
    });

    if (data.ticketTypes?.length) {
      await prisma.ticketType.createMany({
        data: data.ticketTypes.map((tt) => ({
          eventId: event.id,
          name: tt.name,
          description: tt.description,
          price: parseFloat(tt.price),
          quantity: parseInt(tt.quantity),
          saleStart: new Date(tt.saleStart),
          saleEnd: new Date(tt.saleEnd),
          benefits: tt.benefits || [],
          refundPolicy: tt.refundPolicy || 'DAYS_7_BEFORE',
        })),
      });
    }

    if (data.faqs?.length) {
      await prisma.eventFAQ.createMany({
        data: data.faqs.map((f, i) => ({
          eventId: event.id,
          question: f.question,
          answer: f.answer,
          order: i,
        })),
      });
    }

    await logActivity({
      userId: req.user.id,
      eventId: event.id,
      action: 'CREATE',
      entity: 'Event',
      entityId: event.id,
      ipAddress: req.ip,
    });

    const fullEvent = await prisma.event.findUnique({
      where: { id: event.id },
      include: eventInclude,
    });

    res.status(201).json({ success: true, event: fullEvent });
  } catch (err) {
    next(err);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) throw new AppError('Event not found', 404);
    if (event.organizerId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized', 403);
    }

    const updated = await prisma.event.update({
      where: { id: req.params.id },
      data: {
        ...req.body,
        startDate: req.body.startDate ? new Date(req.body.startDate) : undefined,
        endDate: req.body.endDate ? new Date(req.body.endDate) : undefined,
        bannerUrl: req.file ? `/uploads/${req.file.filename}` : req.body.bannerUrl,
      },
      include: eventInclude,
    });

    res.json({ success: true, event: updated });
  } catch (err) {
    next(err);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) throw new AppError('Event not found', 404);
    if (event.organizerId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized', 403);
    }

    await prisma.event.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
};

const publishEvent = async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) throw new AppError('Event not found', 404);
    if (event.organizerId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized', 403);
    }

    const updated = await prisma.event.update({
      where: { id: req.params.id },
      data: { status: 'PUBLISHED' },
      include: eventInclude,
    });
    res.json({ success: true, event: updated });
  } catch (err) {
    next(err);
  }
};

const cancelEvent = async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) throw new AppError('Event not found', 404);
    if (event.organizerId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized', 403);
    }

    const updated = await prisma.event.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
      include: eventInclude,
    });

    await logActivity({
      userId: req.user.id,
      eventId: event.id,
      action: 'CANCEL',
      entity: 'Event',
      entityId: event.id,
      ipAddress: req.ip,
    });

    res.json({ success: true, event: updated });
  } catch (err) {
    next(err);
  }
};

const getCategories = async (req, res, next) => {
  try {
    const categories = await prisma.event.groupBy({
      by: ['category'],
      where: { status: 'PUBLISHED' },
      _count: { category: true },
    });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};

const getOrganizerEvents = async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      where: { organizerId: req.user.id },
      include: eventInclude,
      orderBy: { startDate: 'desc' },
    });
    res.json({ success: true, events });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  publishEvent,
  cancelEvent,
  getCategories,
  getOrganizerEvents,
};
