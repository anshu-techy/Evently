const AppError = require('../utils/AppError');
const { verifyAccessToken } = require('../utils/jwt');

// JWT authentication middleware.
// Expects Authorization: Bearer <token>
module.exports = function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header) throw new AppError('Authentication required', 401);

    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new AppError('Authentication required', 401);

    const decoded = verifyAccessToken(token);

    req.user = {
      id: decoded.userId,
      role: decoded.role,
    };

    return next();
  } catch (err) {
    return next(new AppError('Invalid or expired token', 401));
  }
};

