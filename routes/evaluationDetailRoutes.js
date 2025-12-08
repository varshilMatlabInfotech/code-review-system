const express = require('express');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');

// GET /api/evaluation/:identifier - Get specific evaluation
router.get('/:identifier', evaluationController.getEvaluationById);

module.exports = router;

