const fs = require('fs').promises;
const path = require('path');

async function cleanupOldEvaluations(retentionDays = 1) {
  const evaluationsDir = path.join(process.cwd(), 'evaluations');
  const uploadsDir = path.join(process.cwd(), 'uploads');
  const retentionMs = retentionDays * 24 * 60 * 60 * 1000; // Convert days to milliseconds
  const now = Date.now();
  let deletedCount = 0;
  let errorCount = 0;

  try {
    // Clean up evaluations directory
    const evalStats = await cleanupDirectory(evaluationsDir, retentionMs, now);
    deletedCount += evalStats.deletedCount;
    errorCount += evalStats.errorCount;

    // Clean up uploads directory
    const uploadStats = await cleanupDirectory(uploadsDir, retentionMs, now);
    deletedCount += uploadStats.deletedCount;
    errorCount += uploadStats.errorCount;

    return {
      success: true,
      deletedCount,
      errorCount,
      message: `Cleanup completed: ${deletedCount} items deleted, ${errorCount} errors`
    };
  } catch (error) {
    console.error('Cleanup error:', error);
    return {
      success: false,
      deletedCount,
      errorCount,
      message: `Cleanup failed: ${error.message}`
    };
  }
}

async function cleanupDirectory(directoryPath, retentionMs, now) {
  let deletedCount = 0;
  let errorCount = 0;

  try {
    // Check if directory exists
    try {
      await fs.access(directoryPath);
    } catch {
      // Directory doesn't exist, return early
      return { deletedCount: 0, errorCount: 0 };
    }

    const entries = await fs.readdir(directoryPath, { withFileTypes: true });

    for (const entry of entries) {
      const entryPath = path.join(directoryPath, entry.name);

      try {
        const stats = await fs.stat(entryPath);
        const age = now - stats.mtimeMs; // Use modification time

        if (age > retentionMs) {
          if (entry.isDirectory()) {
            await fs.rm(entryPath, { recursive: true, force: true });
            console.log(`Deleted old directory: ${entry.name}`);
          } else {
            await fs.unlink(entryPath);
            console.log(`Deleted old file: ${entry.name}`);
          }
          deletedCount++;
        }
      } catch (error) {
        console.error(`Error cleaning up ${entryPath}:`, error.message);
        errorCount++;
        // Continue with next entry even if this one fails
      }
    }
  } catch (error) {
    console.error(`Error reading directory ${directoryPath}:`, error.message);
    errorCount++;
  }

  return { deletedCount, errorCount };
}

async function cleanupEvaluations(retentionDays = 1) {
  return cleanupOldEvaluations(retentionDays);
}

module.exports = {
  cleanupOldEvaluations,
  cleanupEvaluations
};

