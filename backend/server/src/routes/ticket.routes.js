const express = require('express');
const authenticate = require('../middleware/auth.middleware');

const ticketController = require('../controllers/ticket.controller');

const router = express.Router();

router.get('/', authenticate, ticketController.listMyTickets);

module.exports = router;

