const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const swaggerUi = require('swagger-ui-express');


const config = require('./config');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const swaggerSpec = require('./config/swagger');
const logger = require('./utils/logger');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const eventRoutes = require('./routes/event.routes');
const bookingRoutes = require('./routes/booking.routes');
const paymentRoutes = require('./routes/payment.routes');
const ticketRoutes = require('./routes/ticket.routes');
const qrRoutes = require('./routes/qr.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const refundRoutes = require('./routes/refund.routes');

const prisma = require('./config/db');
const { releaseExpiredHolds } = require('./services/waitlist.service');


async function createApp() {
  const app = express();

  // Raw body for Stripe webhooks
  app.use('/api/payment/webhook', express.raw({ type: 'application/json' }));

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false, // keep compatible with file uploads/QR pages
  }));
  app.use(compression());

  app.use(cors({
    origin: config.clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }));

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // ── Request Logging ─────────────────────────────────────────────
  app.use(requestLogger);

  // ── Static Files (Uploads) ──────────────────────────────────────
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // ── Swagger API Documentation ───────────────────────────────────
  if (config.nodeEnv !== 'production') {
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
      explorer: true,
      customSiteTitle: 'EventHub API Docs',
      customCss: '.swagger-ui .topbar { display: none }',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
      },
    }));

    // Serve raw swagger JSON
    app.get('/api/docs.json', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(swaggerSpec);
    });
  }

  // Attach socket.io (if server.js has set it)
  app.use((req, res, next) => {
    req.io = app.get('io');
    next();
  });

  // ── Rate Limiting ───────────────────────────────────────────────
  const limiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMaxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests' },
  });
  app.use('/api', limiter);

  // ── Health Check ────────────────────────────────────────────────
  app.get('/api/health', async (req, res) => {
    const healthStatus = {
      success: true,
      message: 'Event Ticketing API is running',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };

    // Check database connectivity
    try {
      await prisma.$queryRaw`SELECT 1`;
      healthStatus.database = 'connected';
    } catch {
      healthStatus.database = 'disconnected';
      healthStatus.success = false;
    }

    // Check Redis connectivity (optional)
    try {
      const { ping } = require('./services/cache.service');
      const redisOk = await ping();
      healthStatus.redis = redisOk ? 'connected' : 'not configured';
    } catch {
      healthStatus.redis = 'error';
    }

    // Check Stripe connectivity (optional)
    try {
      const stripe = require('./config/stripe');
      await stripe.balance.retrieve();
      healthStatus.stripe = 'connected';
    } catch {
      healthStatus.stripe = 'error';
    }

    const statusCode = healthStatus.success ? 200 : 503;
    return res.status(statusCode).json(healthStatus);
  });

  // ── API Routes ──────────────────────────────────────────────────
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/payment', paymentRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/qr', qrRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/refund', refundRoutes);

  // 404 handler for unknown API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
  });

  // ── Global Error Handler ────────────────────────────────────────
  app.use(errorHandler);

  // ── Background Jobs ─────────────────────────────────────────────
  // Seat-release + waitlist hold release (every 60 seconds)
  setInterval(async () => {
    try {
      await releaseExpiredHolds(prisma, app.get('io'));

      // Seat release for RESERVED seats beyond reservedUntil
      const now = new Date();
      const expiredSeats = await prisma.seat.findMany({
        where: { status: 'RESERVED', reservedUntil: { lt: now } },
        select: { id: true, eventId: true },
      });

      if (!expiredSeats.length) return;

      const expiredIds = expiredSeats.map((s) => s.id);
      await prisma.seat.updateMany({
        where: { id: { in: expiredIds } },
        data: { status: 'AVAILABLE', reservedBy: null, reservedUntil: null },
      });

      // Notify subscribers
      const io = app.get('io');
      const eventIds = [...new Set(expiredSeats.map((s) => s.eventId))];
      if (io) {
        for (const eventId of eventIds) {
          const seats = await prisma.seat.findMany({ where: { eventId } });
          io.to(`event:${eventId}`).emit('seats:updated', seats);
        }
      }
    } catch (err) {
      logger.error('Background cleanup error', { error: err.message, stack: err.stack });
    }
  }, 60_000);

  // Daily analytics aggregation (every 6 hours)
  setInterval(async () => {
    try {
      const { processAnalyticsJob } = require('./services/queue.service');
      await processAnalyticsJob({ type: 'daily-aggregation' });
      logger.info('Daily analytics aggregation triggered');
    } catch (err) {
      logger.error('Analytics aggregation error', { error: err.message });
    }
  }, 6 * 60 * 60 * 1000);

  return app;
}

module.exports = { createApp };

