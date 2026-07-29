const express = require('express');
const qrController = require('../controllers/qr.controller');
const { authenticate } = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');
const validate = require('../middleware/validate');
const { scanQRValidation } = require('../validations/booking.validation');

const router = express.Router();

router.post('/scan', authenticate, authorize('SCANNER', 'ORGANIZER', 'ADMIN'), scanQRValidation, validate, qrController.scanTicket);
router.get('/tickets/:ticketId', authenticate, qrController.getTicketQR);
router.get('/tickets/:ticketId/pdf', authenticate, qrController.downloadTicketPDF);
router.get('/events/:eventId/checkins', authenticate, authorize('SCANNER', 'ORGANIZER', 'ADMIN'), qrController.getCheckInStats);

module.exports = router;
