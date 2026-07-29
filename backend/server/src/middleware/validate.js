const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// Express-validator middleware to convert validation failures into AppError.
module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const details = errors.array().map((e) => ({ param: e.param, msg: e.msg }));
  return next(new AppError('Validation failed', 400, details));
};

