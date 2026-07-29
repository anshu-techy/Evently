const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');
const analyticsController = require('../controllers/analytics.controller');

const router = express.Router();

// Organizer/Admin analytics
router.get('/', authenticate, authorize('ADMIN', 'ORGANIZER'), analyticsController.getAnalytics);

module.exports = router;

