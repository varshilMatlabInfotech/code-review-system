const express = require('express');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');
const upload = require('../middleware/upload');
const { validate, evaluateSchema } = require('../middleware/validator');

router.post(
  '/',
  upload.single('project'),
  validate(evaluateSchema),
  evaluationController.createEvaluation
);

router.get('/', evaluationController.getAllEvaluations);

module.exports = router;

