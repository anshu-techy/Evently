const express = require('express');
const { body } = require('express-validator');

const qrController = require('../controllers/qr.controller');
const authenticate = require('../middleware/auth.middleware');
const authorize = require('../middleware/role.middleware');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/generate', authenticate, qrController.generateQrForTicket);

// Scanner API (venue entry staff)
router.post('/scan', authenticate, authorize('SCANNER'), [
  body('qrToken').notEmpty(),
], validate, qrController.scanQr);

module.exports = router;

