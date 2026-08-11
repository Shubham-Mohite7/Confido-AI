/**
 * Mock Authentication Middleware (FOR TESTING ONLY)
 *
 * Adds a fake user to requests to bypass authentication.
 * This allows testing functionality without login.
 *
 * DO NOT USE IN PRODUCTION!
 */

/**
 * Mock user ID for testing
 * You can change this to match an existing user in your database
 */
const MOCK_USER_ID = '000000000000000000000000'; // Replace with real user ID if needed

const { ApiError } = require('./errorHandler');

/**
 * Mock authentication - DEPRECATED / DISABLED
 */
const mockAuth = async (req, res, next) => {
    next(new ApiError(401, 'Mock authentication is disabled. Please authenticate with a real user account.'));
};

module.exports = { mockAuth };
