const http = require('http');
const path = require('path');
const os = require('os');
const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');

const { createApp } = require('./app');
const config = require('./config');
const logger = require('./utils/logger');
const prisma = require('./config/db');
const { setupWorkers, closeAll: closeQueues } = require('./services/queue.service');
const { close: closeCache } = require('./services/cache.service');

async function start() {
  const app = await createApp();
  const server = http.createServer(app);

  // ── Socket.io Setup ─────────────────────────────────────────────
  const io = new Server(server, {
    cors: {
      origin: config.clientUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  // Redis adapter for horizontal scaling
  if (config.socketio.useRedisAdapter && config.redis.url) {
    const { createClient } = require('redis');
    const pubClient = createClient({ url: config.redis.url });
    const subClient = pubClient.duplicate();

    await Promise.all([pubClient.connect(), subClient.connect()]);
    io.adapter(createAdapter(pubClient, subClient));
    logger.info('Socket.io Redis adapter initialized');
  }

  // Make io available to routers/services via req.io
  app.set('io', io);

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`, { ip: socket.handshake.address });

    socket.on('join:event', (eventId) => {
      if (eventId) {
        socket.join(`event:${eventId}`);
        logger.debug(`Socket ${socket.id} joined event:${eventId}`);
      }
    });

    socket.on('leave:event', (eventId) => {
      if (eventId) {
        socket.leave(`event:${eventId}`);
        logger.debug(`Socket ${socket.id} left event:${eventId}`);
      }
    });

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id}`, { reason });
    });
  });

  // ── BullMQ Workers Setup ───────────────────────────────────────
  if (config.redis.url) {
    setupWorkers();
    logger.info('BullMQ workers initialized');
  }

  // ── Start Server ────────────────────────────────────────────────
  server.listen(config.port, () => {
    logger.info(`Event Ticketing API started`, {
      port: config.port,
      environment: config.nodeEnv,
      hostname: os.hostname(),
      nodeVersion: process.version,
    });
  });

  // ── Graceful Shutdown ───────────────────────────────────────────
  const shutdown = async (signal) => {
    logger.info(`${signal} received — starting graceful shutdown`);

    // Stop accepting new connections
    server.close(async () => {
      logger.info('HTTP server closed');

      // Close Socket.io
      await io.close();
      logger.info('Socket.io closed');

      // Close BullMQ queues
      await closeQueues();
      logger.info('Queue connections closed');

      // Close Redis cache
      await closeCache();
      logger.info('Cache connection closed');

      // Disconnect Prisma
      await prisma.$disconnect();
      logger.info('Database disconnected');

      logger.info('Graceful shutdown complete');
      process.exit(0);
    });

    // Force exit after 30 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  return server;
}

start().catch((err) => {
  logger.error('Fatal error starting server', { error: err.message, stack: err.stack });
  process.exit(1);
});

