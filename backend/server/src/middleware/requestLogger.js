const logger = require('../utils/logger');

/**
 * HTTP request logging middleware.
 * Logs method, URL, status code, response time, and user info.
 */
function requestLogger(req, res, next) {
  const start = Date.now();

  // Capture the original end to log after response is sent
  const originalEnd = res.end;

  res.end = function (...args) {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.originalUrl || req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip || req.connection?.remoteAddress,
      userAgent: req.get('user-agent') || '',
      userId: req.user?.id || 'anonymous',
      role: req.user?.role || 'guest',
    };

    // Log at appropriate level based on status code
    if (res.statusCode >= 500) {
      logger.error('HTTP Request', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('HTTP Request', logData);
    } else {
      logger.info('HTTP Request', logData);
    }

    originalEnd.apply(res, args);
  };

  next();
}

module.exports = requestLogger;

