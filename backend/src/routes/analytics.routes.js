const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { authenticate } = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');

const router = express.Router();

router.get('/dashboard', authenticate, authorize('ORGANIZER', 'ADMIN'), analyticsController.getDashboard);
router.get('/events/:eventId', authenticate, authorize('ORGANIZER', 'ADMIN'), analyticsController.getEventAnalytics);

module.exports = router;
