const express = require('express');
const refundController = require('../controllers/refund.controller');
const { authenticate } = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');

const router = express.Router();

router.post('/', authenticate, refundController.requestRefund);
router.get('/', authenticate, authorize('ORGANIZER', 'ADMIN'), refundController.getRefundRequests);
router.patch('/:id/approve', authenticate, authorize('ORGANIZER', 'ADMIN'), refundController.approveRefund);
router.patch('/:id/reject', authenticate, authorize('ORGANIZER', 'ADMIN'), refundController.rejectRefund);

module.exports = router;
