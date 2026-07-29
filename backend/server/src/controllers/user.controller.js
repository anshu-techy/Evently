const path = require('path');
const prisma = require('../config/db');
const AppError = require('../utils/AppError');
const { hashPassword, comparePassword } = require('../utils/password');
const config = require('../config');

async function getProfile(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatar: true, role: true, isVerified: true, isOrganizerVerified: true, createdAt: true },
    });
    if (!user) throw new AppError('User not found', 404);

    return res.json({ success: true, user });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { firstName, lastName, phone } = req.body;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(firstName ? { firstName } : {}),
        ...(lastName ? { lastName } : {}),
        ...(phone ? { phone } : {}),
      },
      select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatar: true, role: true, isVerified: true, isOrganizerVerified: true },
    });

    return res.json({ success: true, user: updated });
  } catch (err) {
    return next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    // This expects multer to have stored the file at req.file.
    if (!req.file) throw new AppError('No file uploaded', 400);

    const url = `/uploads/${req.file.filename}`;
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { avatar: url },
      select: { id: true, avatar: true },
    });

    return res.json({ success: true, user: updated });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) throw new AppError('User not found', 404);

    const ok = await comparePassword(currentPassword, user.password);
    if (!ok) throw new AppError('Current password is incorrect', 400);

    const hashedPassword = await hashPassword(newPassword);
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashedPassword } });

    return res.json({ success: true, message: 'Password updated' });
  } catch (err) {
    return next(err);
  }
}

async function verifyOrganizer(req, res, next) {
  try {
    // Placeholder: real flow should be admin-driven. For now, allow organizer to mark verified if needed.
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { isOrganizerVerified: true },
      select: { id: true, isOrganizerVerified: true },
    });

    return res.json({ success: true, user: updated });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
  verifyOrganizer,
};

