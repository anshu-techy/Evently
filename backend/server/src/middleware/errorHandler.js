const AppError = require('../utils/AppError');

// Central error handler.
// - Production: hide stack traces.
// - Development: include stack.
module.exports = function errorHandler(err, req, res, next) {
  // eslint-disable-line no-unused-vars
  const statusCode = err instanceof AppError ? err.statusCode : 500;

  const payload = {
    success: false,
    message: err.message || 'Internal Server Error',
  };

  if (err.details) payload.details = err.details;

  if (process.env.NODE_ENV !== 'production') {
    payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
};

