const fs = require('fs').promises;
const path = require('path');

function sanitizeName(name) {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 50);
}

function createEvaluationDir(name) {
  const sanitized = sanitizeName(name);
  const timestamp = Date.now();
  return `${sanitized}_${timestamp}`;
}

async function ensureDirectoriesExist() {
  const directories = [
    path.join(process.cwd(), 'evaluations'),
    path.join(process.cwd(), 'uploads')
  ];

  for (const dir of directories) {
    try {
      await fs.access(dir);
      // Directory exists, no need to create
    } catch (error) {
      // Directory doesn't exist, create it
      try {
        await fs.mkdir(dir, { recursive: true });
        console.log(`Created directory: ${dir}`);
      } catch (createError) {
        console.error(`Failed to create directory ${dir}:`, createError.message);
        throw createError;
      }
    }
  }
}

module.exports = {
  sanitizeName,
  createEvaluationDir,
  ensureDirectoriesExist
};

