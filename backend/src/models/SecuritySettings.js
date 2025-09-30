const mongoose = require('mongoose');

const securitySettingsSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    unique: true,
    index: true
  },

  // Authentication Settings
  authentication: {
    requireTwoFactor: {
      type: Boolean,
      default: false
    },
    twoFactorMethods: [{
      type: String,
      enum: ['sms', 'email', 'authenticator', 'biometric']
    }],
    sessionTimeout: {
      type: Number,
      default: 30, // minutes
      min: 5,
      max: 1440
    },
    maxConcurrentSessions: {
      type: Number,
      default: 3,
      min: 1,
      max: 10
    },
    rememberMeDuration: {
      type: Number,
      default: 7, // days
      max: 30
    },
    requireEmailVerification: {
      type: Boolean,
      default: true
    },
    allowSocialLogin: {
      type: Boolean,
      default: false
    },
    socialProviders: [{
      provider: {
        type: String,
        enum: ['google', 'microsoft', 'facebook', 'apple']
      },
      enabled: Boolean,
      clientId: String
    }]
  },

  // Password Policy
  passwordPolicy: {
    minLength: {
      type: Number,
      default: 8,
      min: 6,
      max: 32
    },
    requireUppercase: {
      type: Boolean,
      default: true
    },
    requireLowercase: {
      type: Boolean,
      default: true
    },
    requireNumbers: {
      type: Boolean,
      default: true
    },
    requireSpecialChars: {
      type: Boolean,
      default: true
    },
    preventReuse: {
      type: Number,
      default: 5 // Remember last N passwords
    },
    expirationDays: {
      type: Number,
      default: 90,
      min: 0, // 0 means no expiration
      max: 365
    },
    enforceComplexity: {
      type: Boolean,
      default: true
    },
    blockCommonPasswords: {
      type: Boolean,
      default: true
    }
  },

  // Account Lockout Policy
  lockoutPolicy: {
    enabled: {
      type: Boolean,
      default: true
    },
    maxAttempts: {
      type: Number,
      default: 5,
      min: 3,
      max: 10
    },
    lockoutDuration: {
      type: Number,
      default: 30, // minutes
      min: 5,
      max: 1440
    },
    resetAttemptsAfter: {
      type: Number,
      default: 30, // minutes
      min: 5,
      max: 60
    },
    notifyOnLockout: {
      type: Boolean,
      default: true
    },
    requireCaptchaAfter: {
      type: Number,
      default: 3 // attempts
    }
  },

  // Access Control
  accessControl: {
    ipWhitelist: [{
      ip: String,
      description: String,
      addedBy: mongoose.Schema.Types.ObjectId,
      addedAt: Date
    }],
    ipBlacklist: [{
      ip: String,
      reason: String,
      addedBy: mongoose.Schema.Types.ObjectId,
      addedAt: Date,
      expiresAt: Date
    }],
    geoRestrictions: {
      enabled: Boolean,
      allowedCountries: [String],
      blockedCountries: [String]
    },
    deviceRestrictions: {
      requireKnownDevice: Boolean,
      maxDevicesPerUser: Number,
      deviceApprovalRequired: Boolean
    },
    timeRestrictions: [{
      roleId: mongoose.Schema.Types.ObjectId,
      allowedDays: [Number], // 0-6 (Sunday-Saturday)
      allowedHours: {
        start: String, // "HH:MM"
        end: String    // "HH:MM"
      }
    }]
  },

  // Data Protection
  dataProtection: {
    encryptionMethod: {
      type: String,
      enum: ['AES-256', 'RSA-2048', 'RSA-4096'],
      default: 'AES-256'
    },
    encryptSensitiveData: {
      type: Boolean,
      default: true
    },
    dataRetentionDays: {
      type: Number,
      default: 365, // Keep data for 1 year
      min: 30
    },
    autoDeleteInactiveAccounts: {
      type: Boolean,
      default: false
    },
    inactiveAccountThreshold: {
      type: Number,
      default: 180 // days
    },
    anonymizeDeletedData: {
      type: Boolean,
      default: true
    },
    requireDataProcessingConsent: {
      type: Boolean,
      default: true
    }
  },

  // Audit Settings
  auditSettings: {
    enabled: {
      type: Boolean,
      default: true
    },
    logLevel: {
      type: String,
      enum: ['all', 'critical', 'important', 'minimal'],
      default: 'important'
    },
    retentionDays: {
      type: Number,
      default: 90,
      min: 30,
      max: 365
    },
    logSuccessfulLogins: {
      type: Boolean,
      default: true
    },
    logFailedLogins: {
      type: Boolean,
      default: true
    },
    logDataAccess: {
      type: Boolean,
      default: true
    },
    logDataModification: {
      type: Boolean,
      default: true
    },
    logPermissionChanges: {
      type: Boolean,
      default: true
    },
    logSystemChanges: {
      type: Boolean,
      default: true
    }
  },

  // Security Notifications
  notifications: {
    sendLoginAlerts: {
      type: Boolean,
      default: true
    },
    alertOnNewDevice: {
      type: Boolean,
      default: true
    },
    alertOnSuspiciousActivity: {
      type: Boolean,
      default: true
    },
    alertOnPasswordChange: {
      type: Boolean,
      default: true
    },
    alertOnPermissionChange: {
      type: Boolean,
      default: true
    },
    alertOnDataExport: {
      type: Boolean,
      default: true
    },
    notificationChannels: [{
      type: String,
      enum: ['email', 'sms', 'push', 'webhook']
    }],
    webhookUrl: String,
    emailRecipients: [String],
    smsRecipients: [String]
  },

  // API Security
  apiSecurity: {
    requireApiKey: {
      type: Boolean,
      default: true
    },
    rateLimiting: {
      enabled: {
        type: Boolean,
        default: true
      },
      requestsPerMinute: {
        type: Number,
        default: 60,
        min: 10,
        max: 1000
      },
      requestsPerHour: {
        type: Number,
        default: 1000,
        min: 100,
        max: 10000
      }
    },
    corsEnabled: {
      type: Boolean,
      default: true
    },
    allowedOrigins: [String],
    requireHttps: {
      type: Boolean,
      default: true
    },
    apiKeyRotation: {
      enabled: Boolean,
      rotationDays: Number
    }
  },

  // File Upload Security
  fileUploadSecurity: {
    enabled: {
      type: Boolean,
      default: true
    },
    maxFileSize: {
      type: Number,
      default: 10485760 // 10MB in bytes
    },
    allowedFileTypes: [String],
    blockedFileTypes: {
      type: [String],
      default: ['exe', 'dll', 'bat', 'cmd', 'sh', 'ps1']
    },
    scanForVirus: {
      type: Boolean,
      default: true
    },
    quarantineSuspiciousFiles: {
      type: Boolean,
      default: true
    }
  },

  // Session Security
  sessionSecurity: {
    regenerateSessionId: {
      type: Boolean,
      default: true
    },
    secureCookies: {
      type: Boolean,
      default: true
    },
    sameSiteCookies: {
      type: String,
      enum: ['strict', 'lax', 'none'],
      default: 'strict'
    },
    sessionEncryption: {
      type: Boolean,
      default: true
    },
    invalidateOnPasswordChange: {
      type: Boolean,
      default: true
    }
  },

  // Compliance Settings
  compliance: {
    gdprCompliant: {
      type: Boolean,
      default: false
    },
    hipaaCompliant: {
      type: Boolean,
      default: false
    },
    ferpaCompliant: {
      type: Boolean,
      default: false
    },
    coppaCompliant: {
      type: Boolean,
      default: false
    },
    dataProcessingAgreement: String,
    privacyPolicyUrl: String,
    termsOfServiceUrl: String,
    cookiePolicyUrl: String
  },

  // Backup Security
  backupSecurity: {
    encryptBackups: {
      type: Boolean,
      default: true
    },
    backupPassword: String, // Should be encrypted
    offSiteBackup: {
      type: Boolean,
      default: false
    },
    backupVerification: {
      type: Boolean,
      default: true
    }
  },

  metadata: {
    lastUpdated: {
      type: Date,
      default: Date.now
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    version: {
      type: Number,
      default: 1
    }
  }
});

// Pre-save middleware to update metadata
securitySettingsSchema.pre('save', function(next) {
  this.metadata.lastUpdated = new Date();
  this.metadata.version += 1;
  next();
});

// Static method to get default security settings
securitySettingsSchema.statics.getDefaultSettings = function() {
  return new this({
    authentication: {
      requireTwoFactor: false,
      sessionTimeout: 30,
      maxConcurrentSessions: 3,
      requireEmailVerification: true
    },
    passwordPolicy: {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSpecialChars: true,
      preventReuse: 5,
      expirationDays: 90
    },
    lockoutPolicy: {
      enabled: true,
      maxAttempts: 5,
      lockoutDuration: 30,
      resetAttemptsAfter: 30
    }
  });
};

// Instance method to validate password against policy
securitySettingsSchema.methods.validatePassword = function(password) {
  const policy = this.passwordPolicy;
  const errors = [];

  if (password.length < policy.minLength) {
    errors.push(`Password must be at least ${policy.minLength} characters long`);
  }

  if (policy.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (policy.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (policy.requireNumbers && !/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (policy.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

const SecuritySettings = mongoose.model('SecuritySettings', securitySettingsSchema);

module.exports = SecuritySettings;