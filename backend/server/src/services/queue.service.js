const { Queue, Worker, QueueScheduler } = require('bullmq');
const config = require('../config');

let connection = null;

/**
 * Get the Redis connection for BullMQ.
 * Falls back gracefully if REDIS_URL is not set.
 */
function getConnection() {
  if (!connection && config.redis.url) {
    connection = {
      host: new URL(config.redis.url).hostname || 'localhost',
      port: Number(new URL(config.redis.url).port) || 6379,
      password: new URL(config.redis.url).password || undefined,
      maxRetriesPerRequest: null,
    };
  }
  return connection;
}

// ─── Queue Definitions ───────────────────────────────────────────

/**
 * Email queue — send transactional emails (welcome, tickets, refunds, etc.)
 */
const emailQueue = config.redis.url
  ? new Queue('email', { connection: getConnection() })
  : null;

/**
 * QR generation queue — generate QR tokens and PDF tickets asynchronously
 */
const qrQueue = config.redis.url
  ? new Queue('qr-generation', { connection: getConnection() })
  : null;

/**
 * Notification queue — push notifications (in-app, email, SMS)
 */
const notificationQueue = config.redis.url
  ? new Queue('notifications', { connection: getConnection() })
  : null;

/**
 * Analytics queue — process analytics aggregations asynchronously
 */
const analyticsQueue = config.redis.url
  ? new Queue('analytics', { connection: getConnection() })
  : null;

// ─── Job Producer Helpers ────────────────────────────────────────

/**
 * Add an email job to the queue.
 * @param {Object} data - { to, subject, text, html, templateName, context }
 * @param {Object} [opts] - BullMQ job options (delay, priority, etc.)
 */
async function sendEmailJob(data, opts = {}) {
  if (!emailQueue) {
    // eslint-disable-next-line no-console
    console.warn('[Queue] Redis not configured; email sent synchronously');
    return null;
  }
  return emailQueue.add('send-email', data, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { age: 3600 * 24 },
    ...opts,
  });
}

/**
 * Add a QR generation job.
 * @param {Object} data - { bookingId, tickets, event, user }
 * @param {Object} [opts]
 */
async function generateQRJob(data, opts = {}) {
  if (!qrQueue) {
    // eslint-disable-next-line no-console
    console.warn('[Queue] Redis not configured; QR generated synchronously');
    return null;
  }
  return qrQueue.add('generate-qr', data, {
    attempts: 2,
    backoff: { type: 'fixed', delay: 3000 },
    removeOnComplete: { age: 3600 * 24 },
    ...opts,
  });
}

/**
 * Add a notification job.
 * @param {Object} data - { userId, type, title, message, metadata }
 * @param {Object} [opts]
 */
async function sendNotificationJob(data, opts = {}) {
  if (!notificationQueue) {
    // eslint-disable-next-line no-console
    console.warn('[Queue] Redis not configured; notification sent synchronously');
    return null;
  }
  return notificationQueue.add('send-notification', data, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { age: 3600 * 24 },
    ...opts,
  });
}

/**
 * Add an analytics processing job.
 * @param {Object} data - { type, entityId, date }
 * @param {Object} [opts]
 */
async function processAnalyticsJob(data, opts = {}) {
  if (!analyticsQueue) {
    return null;
  }
  return analyticsQueue.add('process-analytics', data, {
    attempts: 2,
    removeOnComplete: { age: 3600 * 24 * 7 },
    ...opts,
  });
}

// ─── Worker Setup ────────────────────────────────────────────────

/**
 * Initialize all workers. Call this once at server startup.
 * Each worker processes jobs from its respective queue.
 */
function setupWorkers() {
  if (!config.redis.url) {
    // eslint-disable-next-line no-console
    console.log('[Queue] Redis not configured — workers not started');
    return;
  }

  const conn = getConnection();

  // Email Worker
  new Worker('email', async (job) => {
    const { to, subject, text, html } = job.data;
    const { sendEmail } = require('./email.service');
    await sendEmail({ to, subject, text, html });
  }, { connection: conn, concurrency: 5 });

  // QR Generation Worker
  new Worker('qr-generation', async (job) => {
    const { tickets, event, user } = job.data;
    const prisma = require('../config/db');
    const { encryptPayload } = require('./qr.service');

    for (const ticket of tickets) {
      const payload = {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        eventId: event.id,
        eventTitle: event.title,
        userId: user.id,
        userName: `${user.firstName} ${user.lastName}`,
      };

      const qrToken = encryptPayload(payload);

      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { qrToken, qrCodeData: qrToken },
      });
    }
  }, { connection: conn, concurrency: 3 });

  // Notification Worker
  new Worker('notifications', async (job) => {
    const { userId, type, title, message, metadata } = job.data;
    const prisma = require('../config/db');

    await prisma.notification.create({
      data: { userId, type, title, message, metadata: metadata || {} },
    });

    // If email notification, also send email
    if (type === 'EMAIL') {
      const { sendEmail, emailTemplates } = require('./email.service');
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, firstName: true } });
      if (user) {
        await sendEmail({
          to: user.email,
          subject: title,
          text: message,
          html: `<p>${message}</p>`,
        });
      }
    }
  }, { connection: conn, concurrency: 5 });

  // Analytics Worker
  new Worker('analytics', async (job) => {
    const { type } = job.data;
    const prisma = require('../config/db');

    if (type === 'daily-aggregation') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [revenueResult, ticketSales, newUsers, refunds] = await Promise.all([
        prisma.payment.aggregate({
          where: { createdAt: { gte: today }, status: 'COMPLETED' },
          _sum: { amount: true },
        }),
        prisma.ticket.count({
          where: { createdAt: { gte: today } },
        }),
        prisma.user.count({
          where: { createdAt: { gte: today } },
        }),
        prisma.refund.count({
          where: { createdAt: { gte: today }, status: 'PROCESSED' },
        }),
      ]);

      await prisma.platformAnalytics.upsert({
        where: { date: today },
        update: {
          totalRevenue: revenueResult._sum.amount || 0,
          ticketSales,
          newUsers,
          refunds,
        },
        create: {
          date: today,
          totalRevenue: revenueResult._sum.amount || 0,
          ticketSales,
          newUsers,
          refunds,
        },
      });
    }
  }, { connection: conn, concurrency: 1 });
}

/**
 * Gracefully close all queue connections.
 */
async function closeAll() {
  const queues = [emailQueue, qrQueue, notificationQueue, analyticsQueue].filter(Boolean);
  await Promise.all(queues.map((q) => q.close()));
  // eslint-disable-next-line no-console
  console.log('[Queue] All queues closed');
}

module.exports = {
  sendEmailJob,
  generateQRJob,
  sendNotificationJob,
  processAnalyticsJob,
  setupWorkers,
  closeAll,
};

