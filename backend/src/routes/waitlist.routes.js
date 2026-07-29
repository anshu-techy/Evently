const express = require('express');
const waitlistController = require('../controllers/waitlist.controller');
const { authenticate } = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');

const router = express.Router();

router.post('/', authenticate, waitlistController.join);
router.get('/my', authenticate, waitlistController.getMyWaitlist);
router.get('/:eventId', authenticate, authorize('ORGANIZER', 'ADMIN'), waitlistController.getWaitlist);

module.exports = router;
