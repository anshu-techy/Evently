require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function optional(name, defaultValue) {
  return process.env[name] || defaultValue;
}

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',

  port: Number(process.env.PORT || 4000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  upload: {
    dir: process.env.UPLOAD_DIR || 'uploads',
    maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 10),
  },

  database: {
    url: required('DATABASE_URL'),
    // Connection pooling config for production
    pool: {
      min: Number(optional('DATABASE_POOL_MIN', 2)),
      max: Number(optional('DATABASE_POOL_MAX', 10)),
      idleTimeoutMs: Number(optional('DATABASE_IDLE_TIMEOUT_MS', 30000)),
    },
  },

  redis: {
    url: optional('REDIS_URL', ''),
    // Used for caching, BullMQ queues, and Socket.io adapter
  },

  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: required('JWT_REFRESH_SECRET'),
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  qr: {
    secret: required('QR_SECRET'),
    issuer: process.env.QR_ISSUER || 'eventhub',
    ttlMinutes: Number(process.env.QR_TTL_MINUTES || 1440),
  },

  email: {
    host: required('SMTP_HOST'),
    port: Number(process.env.SMTP_PORT || 587),
    user: required('SMTP_USER'),
    pass: required('SMTP_PASS'),
    from: process.env.EMAIL_FROM || 'EventHub <noreply@example.com>',
  },

  stripe: {
    secretKey: required('STRIPE_SECRET_KEY'),
    webhookSecret: required('STRIPE_WEBHOOK_SECRET'),
    platformFeePercent: Number(process.env.STRIPE_CONNECT_PLATFORM_FEE_PERCENT || 0.1),
  },

  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MINUTES || 15) * 60 * 1000,
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 200),

  logger: {
    level: optional('LOG_LEVEL', process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
    dir: optional('LOG_DIR', 'logs'),
  },

  cache: {
    defaultTtlSeconds: Number(optional('CACHE_DEFAULT_TTL_SECONDS', 300)),
    eventsTtlSeconds: Number(optional('CACHE_EVENTS_TTL_SECONDS', 60)),
    analyticsTtlSeconds: Number(optional('CACHE_ANALYTICS_TTL_SECONDS', 600)),
  },

  socketio: {
    // Use Redis adapter for horizontal scaling
    useRedisAdapter: optional('SOCKETIO_USE_REDIS_ADAPTER', 'false') === 'true',
    path: optional('SOCKETIO_PATH', '/socket.io'),
  },

  cdn: {
    baseUrl: optional('CDN_BASE_URL', ''),
    // If set, uploaded assets will be served from CDN instead of local /uploads
  },

  monitoring: {
    sentryDsn: optional('SENTRY_DSN', ''),
    // Add Datadog/NewRelic API keys here as needed
  },
};

module.exports = config;

