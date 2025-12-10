const configService = require('../services/configService');
const AppError = require('../errors/AppError');

const getConfig = async (req, res, next) => {
  try {
    const config = configService.getConfig();
    res.json(config);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

module.exports = {
  getConfig
};

