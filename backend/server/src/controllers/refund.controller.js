const prisma = require('../config/db');
const AppError = require('../utils/AppError');

async function requestRefund(req, res, next) {
  try {
    const { bookingId, reason } = req.body;

    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
    if (!booking) throw new AppError('Booking not found', 404);
    if (booking.userId !== req.user.id) throw new AppError('Forbidden', 403);

    // Placeholder policy enforcement.
    // Next iteration will implement RefundPolicy rules and seat release.
    const refund = await prisma.refund.create({
      data: {
        bookingId,
        userId: req.user.id,
        amount: booking.total,
        reason: reason || 'Requested refund',
        status: 'PENDING',
      },
    });

    return res.status(201).json({ success: true, refund });
  } catch (err) {
    return next(err);
  }
}

module.exports = { requestRefund };

