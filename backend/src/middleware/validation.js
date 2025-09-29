const { validationResult } = require('express-validator');

/**
 * Middleware to validate request based on express-validator rules
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const extractedErrors = [];
    errors.array().map(err => extractedErrors.push({ [err.param]: err.msg }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: extractedErrors
    });
  }

  next();
};

/**
 * Custom validators
 */
const customValidators = {
  // Check if value is a valid MongoDB ObjectId
  isMongoId: (value) => {
    const objectIdPattern = /^[0-9a-fA-F]{24}$/;
    return objectIdPattern.test(value);
  },

  // Check if value is a valid email
  isEmail: (value) => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailPattern.test(value);
  },

  // Check if value is a valid phone number
  isPhoneNumber: (value) => {
    const phonePattern = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
    return phonePattern.test(value);
  },

  // Check if value is a valid date
  isValidDate: (value) => {
    const date = new Date(value);
    return !isNaN(date.getTime());
  },

  // Check if date is in the future
  isFutureDate: (value) => {
    const date = new Date(value);
    return date > new Date();
  },

  // Check if date is in the past
  isPastDate: (value) => {
    const date = new Date(value);
    return date < new Date();
  },

  // Check if value is within range
  isInRange: (value, min, max) => {
    const num = parseFloat(value);
    return !isNaN(num) && num >= min && num <= max;
  },

  // Check if array has minimum length
  hasMinLength: (arr, minLength) => {
    return Array.isArray(arr) && arr.length >= minLength;
  },

  // Check if array has maximum length
  hasMaxLength: (arr, maxLength) => {
    return Array.isArray(arr) && arr.length <= maxLength;
  },

  // Check if string matches pattern
  matchesPattern: (value, pattern) => {
    const regex = new RegExp(pattern);
    return regex.test(value);
  }
};

/**
 * Sanitization helpers
 */
const sanitizers = {
  // Remove HTML tags
  stripHtml: (value) => {
    if (typeof value !== 'string') return value;
    return value.replace(/<[^>]*>/g, '');
  },

  // Trim whitespace
  trimWhitespace: (value) => {
    if (typeof value !== 'string') return value;
    return value.trim();
  },

  // Normalize email
  normalizeEmail: (value) => {
    if (typeof value !== 'string') return value;
    return value.toLowerCase().trim();
  },

  // Remove special characters
  removeSpecialChars: (value) => {
    if (typeof value !== 'string') return value;
    return value.replace(/[^\w\s]/gi, '');
  },

  // Escape HTML entities
  escapeHtml: (value) => {
    if (typeof value !== 'string') return value;
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;'
    };
    return value.replace(/[&<>"'/]/g, s => map[s]);
  },

  // Convert to proper case
  toProperCase: (value) => {
    if (typeof value !== 'string') return value;
    return value.replace(/\w\S*/g, txt =>
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
  }
};

/**
 * Common validation rules
 */
const commonRules = {
  // Pagination rules
  paginationRules: () => [
    {
      field: 'page',
      validations: [
        { method: 'optional' },
        { method: 'isInt', options: { min: 1 } },
        { method: 'toInt' }
      ]
    },
    {
      field: 'limit',
      validations: [
        { method: 'optional' },
        { method: 'isInt', options: { min: 1, max: 100 } },
        { method: 'toInt' }
      ]
    },
    {
      field: 'sortBy',
      validations: [
        { method: 'optional' },
        { method: 'isString' },
        { method: 'trim' }
      ]
    },
    {
      field: 'sortOrder',
      validations: [
        { method: 'optional' },
        { method: 'isIn', options: [['asc', 'desc']] }
      ]
    }
  ],

  // Date range rules
  dateRangeRules: () => [
    {
      field: 'fromDate',
      validations: [
        { method: 'optional' },
        { method: 'isISO8601' },
        { method: 'toDate' }
      ]
    },
    {
      field: 'toDate',
      validations: [
        { method: 'optional' },
        { method: 'isISO8601' },
        { method: 'toDate' },
        {
          method: 'custom',
          handler: (value, { req }) => {
            if (req.query.fromDate && value) {
              return new Date(value) >= new Date(req.query.fromDate);
            }
            return true;
          },
          message: 'To date must be after from date'
        }
      ]
    }
  ],

  // Search rules
  searchRules: () => [
    {
      field: 'search',
      validations: [
        { method: 'optional' },
        { method: 'isString' },
        { method: 'trim' },
        { method: 'isLength', options: { min: 1, max: 100 } },
        { method: 'escape' }
      ]
    }
  ]
};

/**
 * Build validation chain from rules
 */
const buildValidationChain = (rules) => {
  const { body, param, query, header } = require('express-validator');

  return rules.map(rule => {
    let chain;

    // Determine the source
    switch (rule.source || 'body') {
      case 'param':
        chain = param(rule.field);
        break;
      case 'query':
        chain = query(rule.field);
        break;
      case 'header':
        chain = header(rule.field);
        break;
      default:
        chain = body(rule.field);
    }

    // Apply validations
    rule.validations.forEach(validation => {
      if (validation.method === 'custom' && validation.handler) {
        chain = chain.custom(validation.handler).withMessage(validation.message || 'Invalid value');
      } else if (chain[validation.method]) {
        if (validation.options) {
          chain = chain[validation.method](...validation.options);
        } else {
          chain = chain[validation.method]();
        }
        if (validation.message) {
          chain = chain.withMessage(validation.message);
        }
      }
    });

    return chain;
  });
};

module.exports = {
  validateRequest,
  customValidators,
  sanitizers,
  commonRules,
  buildValidationChain
};