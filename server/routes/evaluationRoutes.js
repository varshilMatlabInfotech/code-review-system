const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');
const evaluationService = require('../services/evaluationService');
const upload = require('../middleware/upload');
const { validate, evaluateSchema } = require('../middleware/validator');

const evaluationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,                   // 20 evaluations per hour globally (free tier: 250/day)
  keyGenerator: () => 'global',
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many evaluations submitted. Maximum 20 per hour. Please try again later.'
  }
});

router.post(
  '/',
  evaluationLimiter,
  upload.single('project'),
  validate(evaluateSchema),
  evaluationController.createEvaluation
);

router.get('/', evaluationController.getAllEvaluations);

router.get('/notifications', (req, res) => {
  const { evalId } = req.query;

  if (!evalId) {
    return res.status(400).json({ error: 'evalId required' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const handler = (data) => {
    if (data.evalId === evalId) {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      res.end();
      evaluationService.emitter.off('slack:result', handler);
    }
  };

  evaluationService.emitter.on('slack:result', handler);

  req.on('close', () => {
    evaluationService.emitter.off('slack:result', handler);
  });
});

module.exports = router;

