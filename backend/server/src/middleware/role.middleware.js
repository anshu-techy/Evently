const AppError = require('../utils/AppError');

// Role authorization middleware.
// Usage: authorize('ADMIN','ORGANIZER')
module.exports = function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!roles.includes(req.user.role)) return next(new AppError('Insufficient permissions', 403));
    return next();
  };
};

