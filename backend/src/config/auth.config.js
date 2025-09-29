// Authentication configuration
const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;

// Password validation rules based on environment
const passwordRules = {
  development: {
    minLength: 6,
    requireUppercase: false,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: false,
    pattern: /^(?=.*[a-z])(?=.*\d).{6,}$/, // At least one lowercase and one number
    message: 'Password must be at least 6 characters with at least one letter and one number'
  },
  production: {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    message: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character'
  }
};

// Get current password rules
const getCurrentPasswordRules = () => {
  return isDevelopment ? passwordRules.development : passwordRules.production;
};

// JWT configuration
const jwtConfig = {
  accessToken: {
    secret: process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || (isDevelopment ? '24h' : '15m')
  },
  refreshToken: {
    secret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-production',
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  }
};

// Login attempt limits
const loginAttemptConfig = {
  maxAttempts: isDevelopment ? 10 : 5,
  lockoutDuration: isDevelopment ? 5 * 60 * 1000 : 30 * 60 * 1000 // 5 mins dev, 30 mins prod
};

// Session configuration
const sessionConfig = {
  sessionTimeout: isDevelopment ? 24 * 60 * 60 * 1000 : 30 * 60 * 1000, // 24 hours dev, 30 mins prod
  rememberMeDuration: 30 * 24 * 60 * 60 * 1000 // 30 days
};

// Password reset configuration
const passwordResetConfig = {
  tokenExpiry: isDevelopment ? 60 * 60 * 1000 : 10 * 60 * 1000, // 1 hour dev, 10 mins prod
  cooldownPeriod: 5 * 60 * 1000 // 5 minutes between reset requests
};

// Helper function to validate password
const validatePassword = (password) => {
  const rules = getCurrentPasswordRules();

  if (password.length < rules.minLength) {
    return {
      valid: false,
      message: `Password must be at least ${rules.minLength} characters long`
    };
  }

  if (!rules.pattern.test(password)) {
    return {
      valid: false,
      message: rules.message
    };
  }

  return { valid: true };
};

// Helper function to generate secure random token
const generateSecureToken = (length = 32) => {
  const crypto = require('crypto');
  return crypto.randomBytes(length).toString('hex');
};

// Helper function to hash token
const hashToken = (token) => {
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(token).digest('hex');
};

module.exports = {
  passwordRules,
  getCurrentPasswordRules,
  jwtConfig,
  loginAttemptConfig,
  sessionConfig,
  passwordResetConfig,
  validatePassword,
  generateSecureToken,
  hashToken,
  isDevelopment
};