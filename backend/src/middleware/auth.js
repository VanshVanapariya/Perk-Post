const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Extract Bearer token from the Authorization header.
 * @param {import('express').Request} req
 * @returns {string|null}
 */
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim() || null;
}

/**
 * Verify JWT and load the corresponding user from MongoDB.
 */
async function resolveUserFromToken(token) {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  if (!decoded || !decoded.sub) {
    return null;
  }
  return User.findById(decoded.sub);
}

/**
 * Protect middleware: requires a valid Bearer JWT and attaches req.user.
 */
async function protect(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    const user = await resolveUserFromToken(token);
    if (!user) {
      return next(new ApiError(401, 'User account no longer exists. Please log in again.'));
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Your session has expired. Please log in again.'));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid authentication token.'));
    }
    return next(error);
  }
}

/**
 * Optional auth middleware: attaches req.user when a valid token is sent,
 * otherwise lets the request continue anonymously (e.g., public feed).
 */
async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const user = await resolveUserFromToken(token);
    req.user = user || null;
    return next();
  } catch (_error) {
    req.user = null;
    return next();
  }
}

module.exports = { protect, optionalAuth };
