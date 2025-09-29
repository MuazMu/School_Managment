const mongoose = require('mongoose');

const systemConfigSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },

  // Configuration Category and Key
  category: {
    type: String,
    required: true,
    enum: [
      'general',
      'authentication',
      'email',
      'notification',
      'backup',
      'security',
      'feature_flags',
      'integration',
      'performance',
      'ui_theme',
      'data_retention',
      'api_limits',
      'file_storage',
      'reporting'
    ],
    index: true
  },
  key: {
    type: String,
    required: true,
    index: true
  },

  // Configuration Value and Metadata
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  defaultValue: {
    type: mongoose.Schema.Types.Mixed
  },
  dataType: {
    type: String,
    required: true,
    enum: ['string', 'number', 'boolean', 'object', 'array']
  },

  // Configuration Properties
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  isRequired: {
    type: Boolean,
    default: false
  },
  isSecret: {
    type: Boolean,
    default: false
  },
  isReadOnly: {
    type: Boolean,
    default: false
  },
  isSystemLevel: {
    type: Boolean,
    default: false
  },

  // Validation Rules
  validation: {
    minValue: mongoose.Schema.Types.Mixed,
    maxValue: mongoose.Schema.Types.Mixed,
    allowedValues: [mongoose.Schema.Types.Mixed],
    pattern: String, // regex pattern
    minLength: Number,
    maxLength: Number
  },

  // UI Rendering Information
  ui: {
    displayOrder: {
      type: Number,
      default: 0
    },
    inputType: {
      type: String,
      enum: ['text', 'number', 'boolean', 'select', 'textarea', 'password', 'file', 'json']
    },
    placeholder: String,
    helpText: String,
    isVisible: {
      type: Boolean,
      default: true
    },
    groupName: String
  },

  // Version Control
  version: {
    type: Number,
    default: 1
  },
  previousValue: mongoose.Schema.Types.Mixed,
  changeHistory: [{
    value: mongoose.Schema.Types.Mixed,
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    reason: String,
    rollbackId: String
  }],

  // Status and Lifecycle
  status: {
    type: String,
    enum: ['active', 'inactive', 'deprecated'],
    default: 'active',
    index: true
  },
  effectiveFrom: {
    type: Date,
    default: Date.now
  },
  effectiveTo: Date,

  // Environment and Scope
  environment: {
    type: String,
    enum: ['all', 'development', 'staging', 'production'],
    default: 'all'
  },
  scope: {
    type: String,
    enum: ['global', 'organization', 'branch', 'user'],
    default: 'organization'
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Dependencies and Relations
  dependencies: [{
    configKey: String,
    operator: {
      type: String,
      enum: ['equals', 'not_equals', 'greater_than', 'less_than', 'contains']
    },
    value: mongoose.Schema.Types.Mixed
  }],
  tags: [String],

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
    source: {
      type: String,
      enum: ['system', 'admin', 'api', 'import'],
      default: 'admin'
    }
  }
});

// Instance Methods
systemConfigSchema.methods.validateValue = function(value) {
  const validation = this.validation;

  if (!validation) return { valid: true };

  // Type validation
  const expectedType = this.dataType;
  const actualType = Array.isArray(value) ? 'array' : typeof value;

  if (actualType !== expectedType && !(expectedType === 'object' && value !== null)) {
    return { valid: false, error: `Expected ${expectedType}, got ${actualType}` };
  }

  // Range validation for numbers
  if (expectedType === 'number') {
    if (validation.minValue !== undefined && value < validation.minValue) {
      return { valid: false, error: `Value must be at least ${validation.minValue}` };
    }
    if (validation.maxValue !== undefined && value > validation.maxValue) {
      return { valid: false, error: `Value must be at most ${validation.maxValue}` };
    }
  }

  // Length validation for strings
  if (expectedType === 'string') {
    if (validation.minLength && value.length < validation.minLength) {
      return { valid: false, error: `Minimum length is ${validation.minLength}` };
    }
    if (validation.maxLength && value.length > validation.maxLength) {
      return { valid: false, error: `Maximum length is ${validation.maxLength}` };
    }
    if (validation.pattern) {
      const regex = new RegExp(validation.pattern);
      if (!regex.test(value)) {
        return { valid: false, error: 'Value does not match required pattern' };
      }
    }
  }

  // Allowed values validation
  if (validation.allowedValues && validation.allowedValues.length > 0) {
    if (!validation.allowedValues.includes(value)) {
      return { valid: false, error: `Value must be one of: ${validation.allowedValues.join(', ')}` };
    }
  }

  return { valid: true };
};

systemConfigSchema.methods.updateValue = async function(newValue, userId, reason = '') {
  // Validate new value
  const validation = this.validateValue(newValue);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Store previous value in history
  this.changeHistory.push({
    value: this.value,
    changedBy: userId,
    changedAt: new Date(),
    reason: reason,
    rollbackId: new mongoose.Types.ObjectId().toString()
  });

  // Update current value
  this.previousValue = this.value;
  this.value = newValue;
  this.version += 1;
  this.metadata.updatedAt = new Date();
  this.metadata.lastUpdatedBy = userId;

  return await this.save();
};

systemConfigSchema.methods.rollback = async function(rollbackId, userId) {
  const historyEntry = this.changeHistory.find(entry => entry.rollbackId === rollbackId);
  if (!historyEntry) {
    throw new Error('Rollback entry not found');
  }

  return await this.updateValue(historyEntry.value, userId, `Rollback to version from ${historyEntry.changedAt}`);
};

// Static Methods
systemConfigSchema.statics.getConfig = async function(organizationId, key, defaultValue = null) {
  const config = await this.findOne({
    organizationId,
    key,
    status: 'active',
    $or: [
      { effectiveTo: { $exists: false } },
      { effectiveTo: { $gt: new Date() } }
    ]
  });

  if (!config) {
    return defaultValue;
  }

  return config.isSecret ? '***HIDDEN***' : config.value;
};

systemConfigSchema.statics.setConfig = async function(organizationId, key, value, userId, options = {}) {
  let config = await this.findOne({ organizationId, key });

  if (config) {
    return await config.updateValue(value, userId, options.reason);
  } else {
    // Create new config
    config = new this({
      organizationId,
      key,
      value,
      category: options.category || 'general',
      dataType: Array.isArray(value) ? 'array' : typeof value,
      name: options.name || key,
      description: options.description,
      metadata: {
        createdBy: userId,
        source: options.source || 'admin'
      },
      ...options
    });

    return await config.save();
  }
};

systemConfigSchema.statics.getConfigsByCategory = async function(organizationId, category) {
  return await this.find({
    organizationId,
    category,
    status: 'active'
  }).sort({ 'ui.displayOrder': 1, name: 1 });
};

systemConfigSchema.statics.getAllConfigs = async function(organizationId, includeSecrets = false) {
  const configs = await this.find({
    organizationId,
    status: 'active'
  }).sort({ category: 1, 'ui.displayOrder': 1, name: 1 });

  if (!includeSecrets) {
    configs.forEach(config => {
      if (config.isSecret) {
        config.value = '***HIDDEN***';
      }
    });
  }

  return configs;
};

systemConfigSchema.statics.bulkUpdate = async function(organizationId, updates, userId) {
  const results = [];

  for (const update of updates) {
    try {
      const result = await this.setConfig(organizationId, update.key, update.value, userId, {
        reason: update.reason || 'Bulk update'
      });
      results.push({ key: update.key, success: true, config: result });
    } catch (error) {
      results.push({ key: update.key, success: false, error: error.message });
    }
  }

  return results;
};

// Pre-save middleware
systemConfigSchema.pre('save', function(next) {
  if (!this.isNew) {
    this.metadata.updatedAt = new Date();
  }

  // Encrypt secret values (in production, use proper encryption)
  if (this.isSecret && typeof this.value === 'string') {
    // TODO: Implement proper encryption
    // this.value = encrypt(this.value);
  }

  next();
});

// Compound indexes
systemConfigSchema.index({ organizationId: 1, key: 1 }, { unique: true });
systemConfigSchema.index({ organizationId: 1, category: 1 });
systemConfigSchema.index({ organizationId: 1, status: 1 });
systemConfigSchema.index({ organizationId: 1, scope: 1 });

const SystemConfig = mongoose.model('SystemConfig', systemConfigSchema);

module.exports = SystemConfig;