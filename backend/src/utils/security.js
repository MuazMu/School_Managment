const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const xss = require('xss');
const DOMPurify = require('isomorphic-dompurify');

class SecurityUtils {
  // Input validation and sanitization
  static sanitizeInput(input) {
    if (typeof input !== 'string') {
      return input;
    }

    // Remove XSS attempts
    let sanitized = xss(input, {
      whiteList: {}, // No HTML tags allowed
      stripIgnoreTag: true,
      stripIgnoreTagBody: ['script']
    });

    // Additional HTML purification
    sanitized = DOMPurify.sanitize(sanitized, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: []
    });

    // Trim whitespace
    sanitized = sanitized.trim();

    return sanitized;
  }

  static validateEmail(email) {
    if (!email || typeof email !== 'string') {
      return false;
    }

    const sanitizedEmail = this.sanitizeInput(email);
    return validator.isEmail(sanitizedEmail);
  }

  static validatePassword(password) {
    if (!password || typeof password !== 'string') {
      return {
        isValid: false,
        message: 'Password is required'
      };
    }

    const minLength = 8;
    const maxLength = 128;

    if (password.length < minLength) {
      return {
        isValid: false,
        message: `Password must be at least ${minLength} characters long`
      };
    }

    if (password.length > maxLength) {
      return {
        isValid: false,
        message: `Password must be less than ${maxLength} characters long`
      };
    }

    // Check for required character types
    const hasLowercase = /[a-z]/.test(password);
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (!hasLowercase || !hasUppercase || !hasNumbers || !hasSpecialChar) {
      return {
        isValid: false,
        message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
      };
    }

    return {
      isValid: true,
      message: 'Password is valid'
    };
  }

  static validatePhone(phone) {
    if (!phone || typeof phone !== 'string') {
      return false;
    }

    const sanitizedPhone = this.sanitizeInput(phone);
    return validator.isMobilePhone(sanitizedPhone, 'any', { strictMode: false });
  }

  static validateMongoId(id) {
    if (!id || typeof id !== 'string') {
      return false;
    }

    const sanitizedId = this.sanitizeInput(id);
    return validator.isMongoId(sanitizedId);
  }

  static validateURL(url) {
    if (!url || typeof url !== 'string') {
      return false;
    }

    const sanitizedURL = this.sanitizeInput(url);
    return validator.isURL(sanitizedURL, {
      protocols: ['http', 'https'],
      require_protocol: true
    });
  }

  // SQL Injection prevention for MongoDB
  static sanitizeMongoQuery(query) {
    if (query === null || query === undefined) {
      return query;
    }

    if (typeof query === 'string') {
      return this.sanitizeInput(query);
    }

    if (Array.isArray(query)) {
      return query.map(item => this.sanitizeMongoQuery(item));
    }

    if (typeof query === 'object') {
      const sanitizedQuery = {};
      for (const [key, value] of Object.entries(query)) {
        // Prevent NoSQL injection operators
        if (key.startsWith('$') && !this.isAllowedOperator(key)) {
          continue; // Skip potentially dangerous operators
        }

        const sanitizedKey = this.sanitizeInput(key);
        sanitizedQuery[sanitizedKey] = this.sanitizeMongoQuery(value);
      }
      return sanitizedQuery;
    }

    return query;
  }

  static isAllowedOperator(operator) {
    const allowedOperators = [
      '$eq', '$ne', '$gt', '$gte', '$lt', '$lte',
      '$in', '$nin', '$exists', '$type',
      '$and', '$or', '$nor', '$not',
      '$regex', '$options',
      '$all', '$elemMatch', '$size',
      '$sort', '$limit', '$skip',
      '$project', '$match', '$group'
    ];

    return allowedOperators.includes(operator);
  }

  // Password hashing
  static async hashPassword(password, saltRounds = 12) {
    const validation = this.validatePassword(password);
    if (!validation.isValid) {
      throw new Error(validation.message);
    }

    return await bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  // Encryption utilities
  static encrypt(text, secretKey = process.env.ENCRYPTION_KEY) {
    if (!secretKey) {
      throw new Error('Encryption key not provided');
    }

    const algorithm = 'aes-256-gcm';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(algorithm, secretKey);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  static decrypt(encryptedData, secretKey = process.env.ENCRYPTION_KEY) {
    if (!secretKey) {
      throw new Error('Encryption key not provided');
    }

    const algorithm = 'aes-256-gcm';
    const decipher = crypto.createDecipher(algorithm, secretKey);

    if (encryptedData.authTag) {
      decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));
    }

    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  // Token generation
  static generateSecureToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  static generateNumericCode(length = 6) {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // Rate limiting helpers
  static generateRateLimitKey(identifier, action) {
    return `ratelimit:${action}:${identifier}`;
  }

  static isRateLimited(attempts, maxAttempts, timeWindow) {
    return attempts >= maxAttempts;
  }

  // File upload security
  static validateFileType(filename, allowedTypes) {
    if (!filename || typeof filename !== 'string') {
      return false;
    }

    const sanitizedFilename = this.sanitizeInput(filename);
    const fileExtension = sanitizedFilename.split('.').pop()?.toLowerCase();

    return allowedTypes.includes(fileExtension);
  }

  static validateFileSize(fileSize, maxSize) {
    return fileSize <= maxSize;
  }

  static generateSafeFilename(originalFilename) {
    const sanitized = this.sanitizeInput(originalFilename);
    const timestamp = Date.now();
    const random = crypto.randomBytes(8).toString('hex');
    const extension = sanitized.split('.').pop();

    return `${timestamp}_${random}.${extension}`;
  }

  // Headers security
  static getSecurityHeaders() {
    return {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https:; connect-src 'self'; media-src 'self'; object-src 'none'; child-src 'none'; worker-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'self';"
    };
  }

  // CORS configuration
  static getCorsOptions() {
    return {
      origin: function (origin, callback) {
        const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];

        // Allow requests with no origin (mobile apps, etc.)
        if (!origin) return callback(null, true);

        if (allowedOrigins.indexOf(origin) !== -1) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      optionsSuccessStatus: 200,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Branch-ID', 'X-Requested-With']
    };
  }

  // Audit logging
  static createAuditLog(userId, action, resource, details, ipAddress, userAgent) {
    return {
      userId,
      action,
      resource,
      details,
      ipAddress: this.sanitizeInput(ipAddress),
      userAgent: this.sanitizeInput(userAgent),
      timestamp: new Date(),
      severity: this.getActionSeverity(action)
    };
  }

  static getActionSeverity(action) {
    const highSeverityActions = ['delete', 'suspend', 'promote', 'demote', 'reset_password'];
    const mediumSeverityActions = ['create', 'update', 'login', 'logout'];

    if (highSeverityActions.some(a => action.toLowerCase().includes(a))) {
      return 'high';
    } else if (mediumSeverityActions.some(a => action.toLowerCase().includes(a))) {
      return 'medium';
    }

    return 'low';
  }

  // Session security
  static generateSessionId() {
    return crypto.randomBytes(32).toString('base64url');
  }

  static isValidSessionId(sessionId) {
    return typeof sessionId === 'string' &&
           sessionId.length === 43 && // Base64url length for 32 bytes
           /^[A-Za-z0-9_-]+$/.test(sessionId);
  }

  // IP address validation
  static validateIPAddress(ip) {
    if (!ip || typeof ip !== 'string') {
      return false;
    }

    const sanitizedIP = this.sanitizeInput(ip);
    return validator.isIP(sanitizedIP);
  }

  static isPrivateIP(ip) {
    if (!this.validateIPAddress(ip)) {
      return false;
    }

    const privateRanges = [
      /^10\./,
      /^192\.168\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^127\./,
      /^169\.254\./,
      /^::1$/,
      /^fe80:/
    ];

    return privateRanges.some(range => range.test(ip));
  }

  // Time-based security
  static isTimestampValid(timestamp, maxAgeMinutes = 5) {
    const now = Date.now();
    const age = now - timestamp;
    const maxAge = maxAgeMinutes * 60 * 1000;

    return age >= 0 && age <= maxAge;
  }

  static generateTimestamp() {
    return Date.now();
  }

  // API key generation
  static generateAPIKey() {
    const prefix = 'sk_';
    const key = crypto.randomBytes(32).toString('base64url');
    return prefix + key;
  }

  static validateAPIKey(apiKey) {
    if (!apiKey || typeof apiKey !== 'string') {
      return false;
    }

    return /^sk_[A-Za-z0-9_-]{43}$/.test(apiKey);
  }
}

module.exports = SecurityUtils;