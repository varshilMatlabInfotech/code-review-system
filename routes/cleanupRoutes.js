const express = require('express');
const router = express.Router();
const cleanupController = require('../controllers/cleanupController');

// POST /api/cleanup - Manual cleanup trigger
router.post('/', cleanupController.triggerCleanup);

module.exports = router;

