const { cleanupOldEvaluations } = require('../services/cleanupService');
const { getConfig } = require('../config');
const AppError = require('../errors/AppError');

const triggerCleanup = async (req, res, next) => {
  try {
    const config = getConfig();
    const retentionDays = req.body.retentionDays || config.cleanupRetentionDays;

    console.log(`Manual cleanup triggered (retention: ${retentionDays} day(s))`);
    
    const result = await cleanupOldEvaluations(retentionDays);

    res.json({
      success: result.success,
      message: result.message,
      deletedCount: result.deletedCount,
      errorCount: result.errorCount,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(new AppError(`Cleanup failed: ${error.message}`, 500));
  }
};

module.exports = {
  triggerCleanup
};

