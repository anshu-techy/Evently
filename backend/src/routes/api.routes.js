const express = require('express');
const refundController = require('../controllers/refund.controller');
const waitlistController = require('../controllers/waitlist.controller');
const paymentController = require('../controllers/payment.controller');
const analyticsController = require('../controllers/analytics.controller');
const adminController = require('../controllers/admin.controller');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const upload = require('../middleware/upload');

const router = express.Router();

// Refunds
router.post('/refunds', authenticate, refundController.requestRefund);
router.get('/refunds', authenticate, authorize('ORGANIZER', 'ADMIN'), refundController.getRefundRequests);
router.patch('/refunds/:id/approve', authenticate, authorize('ORGANIZER', 'ADMIN'), refundController.approveRefund);
router.patch('/refunds/:id/reject', authenticate, authorize('ORGANIZER', 'ADMIN'), refundController.rejectRefund);

// Waitlist
router.post('/waitlist', authenticate, waitlistController.join);
router.get('/waitlist/my', authenticate, waitlistController.getMyWaitlist);
router.get('/waitlist/:eventId', authenticate, authorize('ORGANIZER', 'ADMIN'), waitlistController.getWaitlist);

// Payments
router.get('/payments', authenticate, paymentController.getPaymentHistory);

// Analytics
router.get('/analytics/dashboard', authenticate, authorize('ORGANIZER', 'ADMIN'), analyticsController.getDashboard);
router.get('/analytics/events/:eventId', authenticate, authorize('ORGANIZER', 'ADMIN'), analyticsController.getEventAnalytics);

// Admin
router.get('/admin/users', authenticate, authorize('ADMIN'), adminController.getUsers);
router.patch('/admin/users/:id/verify', authenticate, authorize('ADMIN'), adminController.verifyOrganizer);
router.patch('/admin/users/:id/role', authenticate, authorize('ADMIN'), adminController.updateUserRole);
router.get('/admin/events', authenticate, authorize('ADMIN'), adminController.getAllEvents);
router.get('/admin/revenue', authenticate, authorize('ADMIN'), adminController.getPlatformRevenue);

// User
router.patch('/profile', authenticate, upload.single('avatar'), userController.updateProfile);
router.post('/favorites', authenticate, userController.toggleFavorite);
router.get('/favorites', authenticate, userController.getFavorites);
router.get('/notifications', authenticate, userController.getNotifications);
router.patch('/notifications/:id/read', authenticate, userController.markNotificationRead);
router.post('/stripe/connect', authenticate, authorize('ORGANIZER'), userController.setupStripeConnect);
router.post('/promo-codes', authenticate, authorize('ORGANIZER', 'ADMIN'), userController.createPromoCode);

module.exports = router;
