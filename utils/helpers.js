function sanitizeName(name) {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 50);
}

function createEvaluationDir(name) {
  const sanitized = sanitizeName(name);
  const timestamp = Date.now();
  return `${sanitized}_${timestamp}`;
}

module.exports = {
  sanitizeName,
  createEvaluationDir
};

