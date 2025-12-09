const express = require('express');
const router = express.Router();

// Import all route modules
const healthRoutes = require('./healthRoutes');
const configRoutes = require('./configRoutes');
const evaluationRoutes = require('./evaluationRoutes');
const evaluationDetailRoutes = require('./evaluationDetailRoutes');
const cleanupRoutes = require('./cleanupRoutes');

// Mount routes
router.use('/health', healthRoutes);
router.use('/api/config', configRoutes);
router.use('/api/evaluate', evaluationRoutes);
router.use('/api/evaluations', evaluationRoutes);
router.use('/api/evaluation', evaluationDetailRoutes);
router.use('/api/cleanup', cleanupRoutes);

module.exports = router;

