const express = require('express');

const router = express.Router();

// Generic fallback route.
router.get('/version', (req, res) => {
  res.json({ success: true, version: '1.0.0' });
});

module.exports = router;

