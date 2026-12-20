const ApiError = require('../utils/ApiError');

/**
 * Catch-all middleware for unmatched API routes.
 */
function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error handler returning structured JSON errors.
 */
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    details = Object.values(err.errors).map((item) => item.message);
    message = details[0] || 'Validation failed.';
  }

  // MongoDB duplicate key error (e.g., email or username already taken)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    message =
      field === 'email'
        ? 'An account with this email already exists.'
        : field === 'username'
          ? 'This username is already taken.'
          : `Duplicate value for ${field}.`;
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload.';
  }

  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    console.error('[Unhandled Error]', err);
    message = 'An unexpected server error occurred.';
  }

  const payload = { success: false, message };
  if (details) payload.errors = details;

  res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
