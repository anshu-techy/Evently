const prisma = require('../config/db');

// Minimal activity logger. If ActivityLog model exists in Prisma, it persists.
// Otherwise, it safely no-ops.
async function logActivity({ userId, action, entity, entityId, ipAddress, metadata }) {
  try {
    if (!prisma.activityLog) return;

    await prisma.activityLog.create({
      data: {
        userId: userId || null,
        action: action || 'ACTION',
        entity: entity || 'Unknown',
        entityId: entityId || null,
        ipAddress: ipAddress || null,
        metadata: metadata || undefined,
      },
    });
  } catch (e) {
    // Do not break core flows due to analytics/logging.
  }
}

module.exports = logActivity;

