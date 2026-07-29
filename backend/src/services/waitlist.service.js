const prisma = require('../config/database');
const config = require('../config');
const { sendEmail, emailTemplates } = require('./email.service');
const { sendSMS, smsTemplates } = require('./sms.service');

const promoteNextWaitlistUser = async (eventId) => {
  const next = await prisma.waitlist.findFirst({
    where: { eventId, isActive: true, notifiedAt: null },
    orderBy: { position: 'asc' },
    include: { user: true, event: true },
  });

  if (!next) return null;

  const holdExpires = new Date(Date.now() + config.waitlistHoldMinutes * 60 * 1000);

  await prisma.waitlist.update({
    where: { id: next.id },
    data: { notifiedAt: new Date(), holdExpires },
  });

  const template = emailTemplates.waitlistPromotion(
    next.user.firstName,
    next.event,
    config.waitlistHoldMinutes
  );
  await sendEmail({ to: next.user.email, ...template });

  if (next.user.phone) {
    await sendSMS(
      next.user.phone,
      `EventHub: Tickets available for "${next.event.title}"! You have ${config.waitlistHoldMinutes} min to purchase.`
    );
  }

  await prisma.notification.create({
    data: {
      userId: next.userId,
      type: 'IN_APP',
      title: 'Tickets Available!',
      message: `Tickets for ${next.event.title} are now available. Complete purchase within ${config.waitlistHoldMinutes} minutes.`,
      metadata: { eventId, holdExpires },
    },
  });

  return next;
};

const releaseExpiredHolds = async () => {
  const expired = await prisma.waitlist.findMany({
    where: {
      isActive: true,
      holdExpires: { lt: new Date() },
      notifiedAt: { not: null },
    },
  });

  for (const entry of expired) {
    await prisma.waitlist.update({
      where: { id: entry.id },
      data: { isActive: false },
    });
    await promoteNextWaitlistUser(entry.eventId);
  }
};

const joinWaitlist = async (eventId, userId) => {
  const existing = await prisma.waitlist.findUnique({
    where: { eventId_userId: { eventId, userId } },
  });
  if (existing?.isActive) return existing;

  const maxPosition = await prisma.waitlist.aggregate({
    where: { eventId, isActive: true },
    _max: { position: true },
  });

  return prisma.waitlist.create({
    data: {
      eventId,
      userId,
      position: (maxPosition._max.position || 0) + 1,
    },
  });
};

module.exports = { promoteNextWaitlistUser, releaseExpiredHolds, joinWaitlist };
