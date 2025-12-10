const Joi = require('joi');

const validate = (schema) => {
  return (req, res, next) => {
    console.log('req.body', req.body);
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details.map(detail => detail.message).join(', ')
      });
    }

    req.body = value;
    next();
  };
};

const evaluateSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required()
    .messages({
      'string.empty': 'Candidate name is required',
      'any.required': 'Candidate name is required'
    }),
  codeType: Joi.string().valid('NODE', 'REACT', 'FULLSTACK').required()
    .messages({
      'any.only': 'codeType must be one of: NODE, REACT, FULLSTACK',
      'any.required': 'codeType is required'
    }),
  slackChannel: Joi.string().trim().optional().allow(null, ''),
  prompt: Joi.string().trim().optional().allow(null, '')
});

module.exports = {
  validate,
  evaluateSchema
};

