const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Validate signup request payload.
 * @returns {{ errors: string[], data: { username: string, email: string, password: string } }}
 */
function validateSignup(body = {}) {
  const errors = [];
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || username.length < 3 || username.length > 30) {
    errors.push('Username must be between 3 and 30 characters.');
  } else if (!USERNAME_REGEX.test(username)) {
    errors.push('Username can only contain letters, numbers, and underscores.');
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push('Please provide a valid email address.');
  }

  if (!password || password.length < 6) {
    errors.push('Password must be at least 6 characters long.');
  } else if (password.length > 128) {
    errors.push('Password cannot exceed 128 characters.');
  }

  return { errors, data: { username, email, password } };
}

/**
 * Validate login request payload.
 * @returns {{ errors: string[], data: { email: string, password: string } }}
 */
function validateLogin(body = {}) {
  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push('Please provide a valid email address.');
  }

  if (!password) {
    errors.push('Password is required.');
  }

  return { errors, data: { email, password } };
}

/**
 * Validate comment text payload.
 * @returns {{ errors: string[], data: { text: string } }}
 */
function validateComment(body = {}) {
  const errors = [];
  const text = typeof body.text === 'string' ? body.text.trim() : '';

  if (!text) {
    errors.push('Comment text cannot be empty.');
  } else if (text.length > 500) {
    errors.push('Comment cannot exceed 500 characters.');
  }

  return { errors, data: { text } };
}

module.exports = {
  isValidObjectId,
  validateSignup,
  validateLogin,
  validateComment,
};
