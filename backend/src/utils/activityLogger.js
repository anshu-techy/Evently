const prisma = require('../config/database');

const logActivity = async ({ userId, eventId, action, entity, entityId, metadata, ipAddress }) => {
  try {
    await prisma.activityLog.create({
      data: { userId, eventId, action, entity, entityId, metadata, ipAddress },
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
};

module.exports = logActivity;
