const express = require('express');
const { getConfig } = require('./config');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

// Import routes
const healthRoutes = require('./routes/healthRoutes');
const configRoutes = require('./routes/configRoutes');
const evaluationRoutes = require('./routes/evaluationRoutes');
const evaluationDetailRoutes = require('./routes/evaluationDetailRoutes');

const app = express();
const config = getConfig();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/health', healthRoutes);
app.use('/api/config', configRoutes);
app.use('/api/evaluate', evaluationRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/evaluation', evaluationDetailRoutes);

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`Interview Evaluation API server running on port ${PORT}`);
  console.log(`AI Provider: ${config.provider.name}`);
  console.log(`MCP Enabled: ${config.mcpEnabled}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  process.exit(0);
});
