const mongoose = require('mongoose');
const { Schema } = mongoose;

const organizationSchema = new Schema({
  name: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
    maxlength: [100, 'Organization name cannot exceed 100 characters']
  },
  code: {
    type: String,
    required: [true, 'Organization code is required'],
    unique: true,
    uppercase: true,
    trim: true,
    match: [/^[A-Z0-9]{3,10}$/, 'Organization code must be 3-10 alphanumeric characters']
  },
  type: {
    type: String,
    required: [true, 'Organization type is required'],
    enum: {
      values: ['school', 'university', 'college', 'institute'],
      message: 'Organization type must be school, university, college, or institute'
    }
  },
  address: {
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true
    },
    coordinates: {
      latitude: {
        type: Number,
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      longitude: {
        type: Number,
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    }
  },
  contact: {
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please provide a valid phone number']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
    },
    website: {
      type: String,
      match: [/^https?:\/\/.+\..+/, 'Please provide a valid website URL']
    }
  },
  settings: {
    academicYearStart: {
      type: Date,
      required: [true, 'Academic year start date is required']
    },
    academicYearEnd: {
      type: Date,
      required: [true, 'Academic year end date is required'],
      validate: {
        validator: function(value) {
          return value > this.settings.academicYearStart;
        },
        message: 'Academic year end date must be after start date'
      }
    },
    currency: {
      type: String,
      required: [true, 'Currency is required'],
      uppercase: true,
      match: [/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code']
    },
    timezone: {
      type: String,
      required: [true, 'Timezone is required'],
      default: 'UTC'
    },
    locale: {
      type: String,
      required: [true, 'Locale is required'],
      default: 'en-US'
    }
  },
  subscription: {
    plan: {
      type: String,
      required: [true, 'Subscription plan is required'],
      enum: {
        values: ['basic', 'premium', 'enterprise'],
        message: 'Subscription plan must be basic, premium, or enterprise'
      },
      default: 'basic'
    },
    status: {
      type: String,
      required: [true, 'Subscription status is required'],
      enum: {
        values: ['active', 'suspended', 'expired', 'trial'],
        message: 'Subscription status must be active, suspended, expired, or trial'
      },
      default: 'trial'
    },
    expiresAt: {
      type: Date,
      required: [true, 'Subscription expiry date is required']
    },
    features: [{
      type: String,
      trim: true
    }]
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
organizationSchema.index({ code: 1 }, { unique: true });
organizationSchema.index({ 'contact.email': 1 }, { unique: true });
organizationSchema.index({ isActive: 1 });
organizationSchema.index({ 'subscription.status': 1 });

// Virtuals
organizationSchema.virtual('isSubscriptionActive').get(function() {
  return this.subscription.status === 'active' && this.subscription.expiresAt > new Date();
});

organizationSchema.virtual('academicYearDuration').get(function() {
  if (this.settings.academicYearStart && this.settings.academicYearEnd) {
    return Math.ceil((this.settings.academicYearEnd - this.settings.academicYearStart) / (1000 * 60 * 60 * 24));
  }
  return null;
});

// Pre-save middleware
organizationSchema.pre('save', function(next) {
  // Generate organization code if not provided
  if (!this.code && this.name) {
    this.code = this.name.replace(/[^A-Z0-9]/gi, '').toUpperCase().substring(0, 6);
  }
  next();
});

// Static methods
organizationSchema.statics.findByCode = function(code) {
  return this.findOne({ code: code.toUpperCase(), isActive: true });
};

organizationSchema.statics.findActiveOrganizations = function() {
  return this.find({
    isActive: true,
    'subscription.status': 'active',
    'subscription.expiresAt': { $gt: new Date() }
  });
};

// Instance methods
organizationSchema.methods.addFeature = function(feature) {
  if (!this.subscription.features.includes(feature)) {
    this.subscription.features.push(feature);
    return this.save();
  }
  return Promise.resolve(this);
};

organizationSchema.methods.removeFeature = function(feature) {
  this.subscription.features = this.subscription.features.filter(f => f !== feature);
  return this.save();
};

organizationSchema.methods.hasFeature = function(feature) {
  return this.subscription.features.includes(feature);
};

module.exports = mongoose.model('Organization', organizationSchema);