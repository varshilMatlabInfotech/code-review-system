const evaluationService = require('../services/evaluationService');
const { getConfig } = require('../config');
const AppError = require('../errors/AppError');

const createEvaluation = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('Project ZIP file is required', 400);
    }

    const { name, codeType, slackChannel, prompt } = req.body;
    const codeTypeUpper = codeType.toUpperCase();
    console.log(`createEvaluation started for ${name} using technology ${codeType}`);
    const { evaluation, evalDirName } = await evaluationService.createEvaluation(
      req.file,
      name.trim(),
      codeTypeUpper,
      slackChannel || null,
      prompt || null
    );

    const config = getConfig();
    const response = {
      success: true,
      candidate: name.trim(),
      code_type: codeTypeUpper,
      ai_provider: config.provider.name,
      evaluation: evaluation
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
};

const getAllEvaluations = (req, res, next) => {
  try {
    const result = evaluationService.getAllEvaluations();
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getEvaluationById = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const result = await evaluationService.getEvaluationById(identifier);
    
    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvaluation,
  getAllEvaluations,
  getEvaluationById
};

