const cron = require('node-cron');
const { cleanupOldEvaluations } = require('../services/cleanupService');
const { getConfig } = require('../config');

let cleanupJob = null;

function startCleanupJob() {
  const config = getConfig();

  if (!config.cleanupEnabled) {
    console.log('Cleanup job is disabled');
    return null;
  }

  const schedule = config.cleanupSchedule;
  const retentionDays = config.cleanupRetentionDays;

  // Validate cron schedule
  if (!cron.validate(schedule)) {
    console.error(`Invalid cron schedule: ${schedule}`);
    return null;
  }

  console.log(`Starting cleanup job with schedule: ${schedule} (retention: ${retentionDays} day(s))`);

  cleanupJob = cron.schedule(schedule, async () => {
    console.log(`[${new Date().toISOString()}] Starting scheduled cleanup...`);
    try {
      const result = await cleanupOldEvaluations(retentionDays);
      console.log(`[${new Date().toISOString()}] Cleanup completed:`, result.message);
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Cleanup job error:`, error.message);
    }
  }, {
    scheduled: true,
    timezone: 'UTC'
  });

  return cleanupJob;
}

function stopCleanupJob() {
  if (cleanupJob) {
    cleanupJob.stop();
    cleanupJob = null;
    console.log('Cleanup job stopped');
  }
}

module.exports = {
  startCleanupJob,
  stopCleanupJob
};

