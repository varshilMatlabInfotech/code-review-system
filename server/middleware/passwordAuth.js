/**
 * Password authentication middleware
 * Checks if user is authenticated via session
 */
const passwordAuth = (req, res, next) => {
  // Skip password check for root route and logout route (handled separately)
  if (req.path === '/' || req.path === '/logout') {
    return next();
  }

  // Check if user is authenticated via session
  if (!req.session || !req.session.authenticated) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized. Please log in first.'
    });
  }

  // User is authenticated, continue to next middleware
  next();
};

module.exports = passwordAuth;

