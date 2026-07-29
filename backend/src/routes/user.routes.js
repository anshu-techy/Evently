const express = require('express');
const userController = require('../controllers/user.controller');
const adminController = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');
const upload = require('../middleware/upload');

const router = express.Router();

router.patch('/profile', authenticate, upload.single('avatar'), userController.updateProfile);
router.post('/favorites', authenticate, userController.toggleFavorite);
router.get('/favorites', authenticate, userController.getFavorites);
router.get('/notifications', authenticate, userController.getNotifications);
router.patch('/notifications/:id/read', authenticate, userController.markNotificationRead);
router.post('/stripe/connect', authenticate, authorize('ORGANIZER'), userController.setupStripeConnect);
router.post('/promo-codes', authenticate, authorize('ORGANIZER', 'ADMIN'), userController.createPromoCode);

router.get('/admin/users', authenticate, authorize('ADMIN'), adminController.getUsers);
router.patch('/admin/users/:id/verify', authenticate, authorize('ADMIN'), adminController.verifyOrganizer);
router.patch('/admin/users/:id/role', authenticate, authorize('ADMIN'), adminController.updateUserRole);
router.get('/admin/events', authenticate, authorize('ADMIN'), adminController.getAllEvents);
router.get('/admin/revenue', authenticate, authorize('ADMIN'), adminController.getPlatformRevenue);

module.exports = router;
