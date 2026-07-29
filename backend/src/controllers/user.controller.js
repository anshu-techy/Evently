const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { createConnectAccount, createAccountLink } = require('../services/stripe.service');

const setupStripeConnect = async (req, res, next) => {
  try {
    let accountId = req.user.stripeAccountId;

    if (!accountId) {
      const account = await createConnectAccount(req.user.email);
      accountId = account.id;
      await prisma.user.update({
        where: { id: req.user.id },
        data: { stripeAccountId: accountId },
      });
    }

    const link = await createAccountLink(accountId);
    res.json({ success: true, url: link.url });
  } catch (err) {
    next(err);
  }
};

const createPromoCode = async (req, res, next) => {
  try {
    const promo = await prisma.promoCode.create({
      data: {
        ...req.body,
        code: req.body.code.toUpperCase(),
        validFrom: new Date(req.body.validFrom),
        validUntil: new Date(req.body.validUntil),
      },
    });
    res.status(201).json({ success: true, promoCode: promo });
  } catch (err) {
    next(err);
  }
};

const toggleFavorite = async (req, res, next) => {
  try {
    const { eventId } = req.body;
    const existing = await prisma.favorite.findUnique({
      where: { userId_eventId: { userId: req.user.id, eventId } },
    });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return res.json({ success: true, favorited: false });
    }

    await prisma.favorite.create({ data: { userId: req.user.id, eventId } });
    res.json({ success: true, favorited: true });
  } catch (err) {
    next(err);
  }
};

const getFavorites = async (req, res, next) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user.id },
      include: {
        event: {
          include: { venue: true, ticketTypes: true },
        },
      },
    });
    res.json({ success: true, favorites });
  } catch (err) {
    next(err);
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, notifications });
  } catch (err) {
    next(err);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    await prisma.notification.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        firstName,
        lastName,
        phone,
        avatar: req.file ? `/uploads/${req.file.filename}` : undefined,
      },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, avatar: true, phone: true,
      },
    });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  setupStripeConnect,
  createPromoCode,
  toggleFavorite,
  getFavorites,
  getNotifications,
  markNotificationRead,
  updateProfile,
};
