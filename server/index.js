const express = require('express');
const path = require('path');
const session = require('express-session');
const { getConfig } = require('./config');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const passwordAuth = require('./middleware/passwordAuth');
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
    credentials: true // Allow credentials (cookies) to be sent
}));

// Session configuration
const sessionSecret = config.sessionSecret;
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true, // Prevent JavaScript access to cookie
    secure: process.env.NODE_ENV === 'production', // Only send over HTTPS in production
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Routes
// Root route - handle password authentication and form display
app.get('/', (req, res) => {
  // Check if user is authenticated via session
  if (req.session.authenticated) {
    return res.render('form');
  }
  
  // Otherwise, show password login page
  res.render('password', { error: null });
});

// Handle POST from password form
app.post('/', (req, res) => {
  const config = getConfig();
  const providedPassword = req.body?.password;
  
  // If password is correct, set session and redirect to form
  if (providedPassword && providedPassword === config.password) {
    req.session.authenticated = true;
    return res.redirect('/');
  }
  
  // Otherwise, show password login page with error
  res.render('password', { error: 'Incorrect password' });
});

// Logout route
app.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Failed to logout' });
    }
    res.redirect('/');
  });
});

// Apply password middleware to all API routes
app.use(passwordAuth);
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
