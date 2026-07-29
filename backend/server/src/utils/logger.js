const winston = require('winston');
const path = require('path');
const config = require('../config');

const logDir = path.join(process.cwd(), 'logs');

/**
 * Structured logger for the EventHub application.
 *
 * Log levels: error, warn, info, http, verbose, debug, silly
 * - Development: console + file (all levels)
 * - Production: console (info+) + file (warn+), JSON format
 */
const logger = winston.createLogger({
  level: config.logger?.level || (config.nodeEnv === 'production' ? 'info' : 'debug'),
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  defaultMeta: {
    service: 'eventhub-api',
    environment: config.nodeEnv,
  },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: config.nodeEnv === 'production'
        ? winston.format.json()
        : winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
              const metaStr = Object.keys(meta).length
                ? `\n  ${JSON.stringify(meta, null, 2)}`
                : '';
              return `${timestamp} [${level}] ${message}${metaStr}`;
            }),
          ),
    }),

    // File transport — all logs
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      format: winston.format.json(),
    }),

    // File transport — errors only
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
      format: winston.format.json(),
    }),
  ],
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logDir, 'exceptions.log'),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logDir, 'rejections.log'),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
});

module.exports = logger;

