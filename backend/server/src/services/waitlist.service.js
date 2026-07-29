const prisma = require('../config/db');

// Releases expired waitlist holds and promotes next users if seats are available.
// This is a production-oriented skeleton; next iteration will fully implement queue rules.
async function releaseExpiredHolds(io) {
  const now = new Date();

  // Release expired seat holds (we store holds in Waitlist.holdExpires in this skeleton).
  const expired = await prisma.waitlist.findMany({
    where: {
      holdExpires: { lt: now },
      isActive: true,
    },
    select: { id: true, eventId: true, position: true },
  });

  if (expired.length) {
    await prisma.waitlist.updateMany({
      where: {
        id: { in: expired.map((w) => w.id) },
      },
      data: { isActive: false },
    });

    if (io) {
      const eventIds = [...new Set(expired.map((x) => x.eventId))];
      for (const eventId of eventIds) {
        io.to(`event:${eventId}`).emit('waitlist:updated');
      }
    }
  }

  // Promotion logic (placeholder): full implementation depends on seat availability.
  // Next iteration will compute seat availability and create bookings for promoted users.
}

module.exports = {
  releaseExpiredHolds,
};

