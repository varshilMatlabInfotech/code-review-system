const express = require('express');
const path = require('path');
const { getConfig } = require('./config');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const { startCleanupJob, stopCleanupJob } = require('./utils/cronJobs');
const { ensureDirectoriesExist } = require('./utils/helpers');
const cors = require('cors')

// Import routes from index
const routes = require('./routes');

const app = express();
const config = getConfig();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
    origin: '*',
}));

// Routes
// Add route to serve the form
app.get('/', (req, res) => {
  res.render('form');
});

app.use(routes);

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Initialize and start server
let server;

async function startServer() {
  try {
    // Ensure required directories exist
    await ensureDirectoriesExist();
    
    // Start server
    const PORT = config.port;
    server = app.listen(PORT, () => {
      console.log(`Interview Evaluation API server running on port ${PORT}`);
      console.log(`AI Provider: ${config.provider.name}`);
      console.log(`MCP Enabled: ${config.mcpEnabled}`);
      
      // Start cleanup cron job
      startCleanupJob();
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  stopCleanupJob();
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  stopCleanupJob();
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

module.exports = app;
