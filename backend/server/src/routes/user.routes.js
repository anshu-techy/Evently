const express = require('express');
const { body } = require('express-validator');

const userController = require('../controllers/user.controller');
const authenticate = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/profile', authenticate, userController.getProfile);

router.put(
  '/profile',
  authenticate,
  [
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('phone').optional().isString().isLength({ min: 6, max: 30 }),
  ],
  validate,
  userController.updateProfile
);

router.post(
  '/avatar',
  authenticate,
  userController.uploadAvatar
);

router.post(
  '/change-password',
  authenticate,
  [
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 8 }),
  ],
  validate,
  userController.changePassword
);

// Example: organizer-only route
router.post('/organizer/verify', authenticate, authorize('ORGANIZER'), userController.verifyOrganizer);

module.exports = router;

