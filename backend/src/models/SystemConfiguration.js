const mongoose = require('mongoose');

const systemConfigurationSchema = new mongoose.Schema({
  // Configuration Information
  key: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  dataType: {
    type: String,
    required: true,
    enum: ['string', 'number', 'boolean', 'object', 'array']
  },

  // Organization Context
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },

  // Configuration Metadata
  category: {
    type: String,
    required: true,
    enum: [
      'general',
      'authentication',
      'email',
      'file_upload',
      'academic',
      'notification',
      'security',
      'backup',
      'integration',
      'ui',
      'system'
    ],
    index: true
  },
  description: {
    type: String,
    trim: true
  },
  isSystemLevel: {
    type: Boolean,
    default: false
  },
  isEditable: {
    type: Boolean,
    default: true
  },
  isVisible: {
    type: Boolean,
    default: true
  },

  // Validation Rules
  validation: {
    required: {
      type: Boolean,
      default: false
    },
    minValue: Number,
    maxValue: Number,
    minLength: Number,
    maxLength: Number,
    pattern: String,
    allowedValues: [mongoose.Schema.Types.Mixed],
    customValidator: String
  },

  // Access Control
  requiredRole: {
    type: String,
    enum: ['super_admin', 'admin', 'staff'],
    default: 'admin'
  },

  // Change History
  changeHistory: [{
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    previousValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    reason: String,
    ipAddress: String,
    userAgent: String
  }],

  // Metadata
  metadata: {
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    version: {
      type: Number,
      default: 1
    }
  }
});

// Instance Methods
systemConfigurationSchema.methods.validate = function() {
  if (!this.validation) return true;

  const validation = this.validation;
  const value = this.value;

  // Required check
  if (validation.required && (value === null || value === undefined || value === '')) {
    throw new Error(`Configuration ${this.key} is required`);
  }

  // Type-specific validation
  switch (this.dataType) {
    case 'string':
      if (typeof value !== 'string') {
        throw new Error(`Configuration ${this.key} must be a string`);
      }
      if (validation.minLength && value.length < validation.minLength) {
        throw new Error(`Configuration ${this.key} must be at least ${validation.minLength} characters`);
      }
      if (validation.maxLength && value.length > validation.maxLength) {
        throw new Error(`Configuration ${this.key} must not exceed ${validation.maxLength} characters`);
      }
      if (validation.pattern && !new RegExp(validation.pattern).test(value)) {
        throw new Error(`Configuration ${this.key} does not match required pattern`);
      }
      break;

    case 'number':
      if (typeof value !== 'number') {
        throw new Error(`Configuration ${this.key} must be a number`);
      }
      if (validation.minValue && value < validation.minValue) {
        throw new Error(`Configuration ${this.key} must be at least ${validation.minValue}`);
      }
      if (validation.maxValue && value > validation.maxValue) {
        throw new Error(`Configuration ${this.key} must not exceed ${validation.maxValue}`);
      }
      break;

    case 'boolean':
      if (typeof value !== 'boolean') {
        throw new Error(`Configuration ${this.key} must be a boolean`);
      }
      break;
  }

  // Allowed values check
  if (validation.allowedValues && validation.allowedValues.length > 0) {
    if (!validation.allowedValues.includes(value)) {
      throw new Error(`Configuration ${this.key} must be one of: ${validation.allowedValues.join(', ')}`);
    }
  }

  return true;
};

systemConfigurationSchema.methods.addToHistory = function(userId, newValue, reason, requestInfo) {
  this.changeHistory.push({
    changedBy: userId,
    changedAt: new Date(),
    previousValue: this.value,
    newValue: newValue,
    reason: reason,
    ipAddress: requestInfo?.ip,
    userAgent: requestInfo?.userAgent
  });

  this.value = newValue;
  this.metadata.lastUpdatedBy = userId;
  this.metadata.updatedAt = new Date();
  this.metadata.version += 1;
};

// Static Methods
systemConfigurationSchema.statics.getConfiguration = async function(key, organizationId, defaultValue = null) {
  const config = await this.findOne({ key, organizationId, isVisible: true });
  return config ? config.value : defaultValue;
};

systemConfigurationSchema.statics.setConfiguration = async function(key, value, organizationId, userId, reason, requestInfo) {
  let config = await this.findOne({ key, organizationId });

  if (config) {
    if (!config.isEditable) {
      throw new Error('Configuration is not editable');
    }
    config.validate();
    config.addToHistory(userId, value, reason, requestInfo);
    await config.save();
  } else {
    config = new this({
      key,
      value,
      organizationId,
      dataType: typeof value,
      category: 'general',
      metadata: {
        createdBy: userId
      }
    });
    config.validate();
    await config.save();
  }

  return config;
};

systemConfigurationSchema.statics.getConfigurationsByCategory = function(category, organizationId) {
  return this.find({
    category,
    organizationId,
    isVisible: true
  }).sort({ key: 1 });
};

systemConfigurationSchema.statics.createDefaultConfigurations = async function(organizationId, userId) {
  const defaultConfigs = [
    // General Settings
    {
      key: 'organization_name',
      value: 'School Management System',
      dataType: 'string',
      category: 'general',
      description: 'Organization display name',
      validation: { required: true, minLength: 1, maxLength: 100 }
    },
    {
      key: 'academic_year_start',
      value: '09-01',
      dataType: 'string',
      category: 'academic',
      description: 'Academic year start date (MM-DD format)',
      validation: { required: true, pattern: '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' }
    },
    {
      key: 'default_timezone',
      value: 'UTC',
      dataType: 'string',
      category: 'general',
      description: 'Default system timezone'
    },

    // Authentication Settings
    {
      key: 'session_timeout',
      value: 480,
      dataType: 'number',
      category: 'authentication',
      description: 'Session timeout in minutes',
      validation: { required: true, minValue: 15, maxValue: 1440 }
    },
    {
      key: 'max_login_attempts',
      value: 5,
      dataType: 'number',
      category: 'security',
      description: 'Maximum login attempts before lockout',
      validation: { required: true, minValue: 3, maxValue: 10 }
    },
    {
      key: 'password_expiry_days',
      value: 90,
      dataType: 'number',
      category: 'security',
      description: 'Password expiry period in days',
      validation: { minValue: 30, maxValue: 365 }
    },

    // Email Settings
    {
      key: 'email_notifications_enabled',
      value: true,
      dataType: 'boolean',
      category: 'email',
      description: 'Enable email notifications'
    },
    {
      key: 'notification_from_email',
      value: 'noreply@school.edu',
      dataType: 'string',
      category: 'email',
      description: 'Default from email address for notifications'
    },

    // File Upload Settings
    {
      key: 'max_file_size_mb',
      value: 10,
      dataType: 'number',
      category: 'file_upload',
      description: 'Maximum file upload size in MB',
      validation: { required: true, minValue: 1, maxValue: 100 }
    },
    {
      key: 'allowed_file_types',
      value: ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx'],
      dataType: 'array',
      category: 'file_upload',
      description: 'Allowed file types for upload'
    },

    // Backup Settings
    {
      key: 'backup_enabled',
      value: true,
      dataType: 'boolean',
      category: 'backup',
      description: 'Enable automatic backups'
    },
    {
      key: 'backup_frequency_hours',
      value: 24,
      dataType: 'number',
      category: 'backup',
      description: 'Backup frequency in hours',
      validation: { required: true, minValue: 1, maxValue: 168 }
    },
    {
      key: 'backup_retention_days',
      value: 30,
      dataType: 'number',
      category: 'backup',
      description: 'Backup retention period in days',
      validation: { required: true, minValue: 7, maxValue: 365 }
    }
  ];

  const createdConfigs = [];

  for (const configData of defaultConfigs) {
    const existingConfig = await this.findOne({ key: configData.key, organizationId });

    if (!existingConfig) {
      const config = new this({
        ...configData,
        organizationId,
        metadata: {
          createdBy: userId
        }
      });

      await config.save();
      createdConfigs.push(config);
    }
  }

  return createdConfigs;
};

// Pre-save middleware
systemConfigurationSchema.pre('save', function(next) {
  if (!this.isNew) {
    this.metadata.updatedAt = new Date();
  }
  next();
});

// Compound indexes
systemConfigurationSchema.index({ organizationId: 1, key: 1 }, { unique: true });
systemConfigurationSchema.index({ organizationId: 1, category: 1, isVisible: 1 });
systemConfigurationSchema.index({ organizationId: 1, isSystemLevel: 1 });

const SystemConfiguration = mongoose.model('SystemConfiguration', systemConfigurationSchema);

module.exports = SystemConfiguration;