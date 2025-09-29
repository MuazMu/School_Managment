const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');

const User = require('../models/User');
const Organization = require('../models/Organization');
const { authMiddleware } = require('../middleware/auth');
const logger = require('../utils/logger');
const emailService = require('../services/emailService');
const authConfig = require('../config/auth.config');

const router = express.Router();

const generateTokens = (userId, organizationId, role) => {
  const accessToken = jwt.sign(
    { userId, organizationId, role, type: 'access' },
    authConfig.jwtConfig.accessToken.secret,
    { expiresIn: authConfig.jwtConfig.accessToken.expiresIn }
  );

  const refreshToken = jwt.sign(
    { userId, organizationId, role, type: 'refresh' },
    authConfig.jwtConfig.refreshToken.secret,
    { expiresIn: authConfig.jwtConfig.refreshToken.expiresIn }
  );

  return { accessToken, refreshToken };
};

// Organization Registration
router.post('/register', [
  body('organizationName').trim().isLength({ min: 2, max: 100 }).withMessage('Organization name must be 2-100 characters'),
  body('adminFirstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),
  body('adminLastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),
  body('adminEmail').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').custom((value) => {
    const validation = authConfig.validatePassword(value);
    if (!validation.valid) {
      throw new Error(validation.message);
    }
    return true;
  }),
  body('branchName').trim().isLength({ min: 2, max: 100 }).withMessage('Branch name must be 2-100 characters'),
  body('branchAddress.city').trim().isLength({ min: 2, max: 50 }).withMessage('City is required'),
  body('branchAddress.country').trim().isLength({ min: 2, max: 50 }).withMessage('Country is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      organizationName,
      adminFirstName,
      adminLastName,
      adminEmail,
      password,
      branchName,
      branchAddress,
      branchContact
    } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ 'personalInfo.email': adminEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Generate unique organization ID
    const organizationId = `ORG_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Create admin user first (without organization reference)
    const adminUser = new User({
      userId: `${organizationId}_ADMIN_001`,
      organizationId,
      branchIds: [],
      role: 'super_admin',
      personalInfo: {
        firstName: adminFirstName,
        lastName: adminLastName,
        email: adminEmail
      },
      uniqueId: `${organizationId.substring(0, 6)}-SA-${new Date().getFullYear()}-0001`,
      credentials: {
        password: password
      },
      status: 'active',
      permissions: ['*']
    });

    await adminUser.save();

    // Create organization with admin as creator
    const organization = new Organization({
      organizationId,
      name: organizationName,
      branches: [],
      createdBy: adminUser._id,
    });

    // Add initial branch
    const initialBranch = organization.addBranch({
      name: branchName,
      address: branchAddress,
      contact: branchContact
    });

    await organization.save();

    // Update admin user with branch information
    adminUser.branchIds = [initialBranch.branchId];
    await adminUser.save();

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(
      adminUser._id,
      organizationId,
      'super_admin'
    );

    // Send welcome email
    try {
      await emailService.sendWelcomeEmail(adminEmail, {
        organizationName,
        adminName: `${adminFirstName} ${adminLastName}`,
        organizationId,
        branchId: initialBranch.branchId
      });
    } catch (emailError) {
      logger.error('Failed to send welcome email:', emailError);
    }

    logger.info(`New organization registered: ${organizationId} by ${adminEmail}`);

    res.status(201).json({
      success: true,
      message: 'Organization registered successfully',
      data: {
        organization: {
          organizationId: organization.organizationId,
          name: organization.name,
          branches: organization.branches
        },
        user: {
          userId: adminUser.userId,
          name: adminUser.fullName,
          email: adminUser.personalInfo.email,
          role: adminUser.role
        },
        tokens: {
          accessToken,
          refreshToken
        }
      }
    });

  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during registration'
    });
  }
});

// User Login
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  body('organizationId').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password, organizationId } = req.body;

    // Find user by email
    let userQuery = { 'personalInfo.email': email, isActive: true };
    if (organizationId) {
      userQuery.organizationId = organizationId;
    }

    const user = await User.findOne(userQuery);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if account is locked
    if (user.isLocked) {
      return res.status(401).json({
        success: false,
        message: 'Account is temporarily locked due to multiple failed login attempts. Please try again later.'
      });
    }

    // Check if account is active
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: 'Account is not active. Please contact your administrator.'
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      await user.incrementLoginAttempts();
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Reset login attempts on successful login
    if (user.credentials.loginAttempts > 0) {
      await user.resetLoginAttempts();
    }

    // Update last login
    user.lastLogin = new Date();
    user.loginHistory.push({
      timestamp: new Date(),
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      location: req.get('CF-IPCountry') || 'Unknown'
    });

    // Keep only last 10 login records
    if (user.loginHistory.length > 10) {
      user.loginHistory = user.loginHistory.slice(-10);
    }

    await user.save();

    // Get organization details
    const organization = await Organization.findByOrganizationId(user.organizationId);

    if (!organization) {
      return res.status(403).json({
        success: false,
        message: 'Organization not found.'
      });
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(
      user._id,
      user.organizationId,
      user.role
    );

    logger.info(`User login: ${email} (${user.role}) for organization ${user.organizationId}`);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          userId: user.userId,
          name: user.fullName,
          email: user.personalInfo.email,
          role: user.role,
          permissions: user.permissions,
          organizationId: user.organizationId,
          branchIds: user.branchIds
        },
        organization: {
          organizationId: organization.organizationId,
          name: organization.name,
          branches: organization.branches,
          subscription: organization.subscription
        },
        tokens: {
          accessToken,
          refreshToken
        }
      }
    });

  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during login'
    });
  }
});

// Refresh Token
router.post('/refresh', [
  body('refreshToken').notEmpty().withMessage('Refresh token is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { refreshToken } = req.body;

    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      const user = await User.findById(decoded.userId);

      if (!user || !user.isActive || user.status !== 'active') {
        throw new Error('User not found or inactive');
      }

      const { accessToken, refreshToken: newRefreshToken } = generateTokens(
        user._id,
        user.organizationId,
        user.role
      );

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: {
          tokens: {
            accessToken,
            refreshToken: newRefreshToken
          }
        }
      });

    } catch (jwtError) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token'
      });
    }

  } catch (error) {
    logger.error('Token refresh error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during token refresh'
    });
  }
});

// Logout
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    // In a production environment, you would typically:
    // 1. Add the token to a blacklist
    // 2. Store blacklisted tokens in Redis with expiration
    // 3. Check blacklist in auth middleware

    logger.info(`User logout: ${req.user.personalInfo.email} (${req.user.role})`);

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during logout'
    });
  }
});

// Send Password Reset
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('organizationId').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, organizationId } = req.body;

    let userQuery = { 'personalInfo.email': email, isActive: true };
    if (organizationId) {
      userQuery.organizationId = organizationId;
    }

    const user = await User.findOne(userQuery);

    // Always return success to prevent email enumeration
    if (!user) {
      return res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent.'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.credentials.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.credentials.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save();

    // Send reset email
    try {
      await emailService.sendPasswordResetEmail(email, {
        name: user.fullName,
        resetToken,
        organizationId: user.organizationId
      });
    } catch (emailError) {
      logger.error('Failed to send password reset email:', emailError);
      user.credentials.passwordResetToken = undefined;
      user.credentials.passwordResetExpires = undefined;
      await user.save();

      return res.status(500).json({
        success: false,
        message: 'Failed to send password reset email'
      });
    }

    res.json({
      success: true,
      message: 'If the email exists, a password reset link has been sent.'
    });

  } catch (error) {
    logger.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Reset Password
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { token, password } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      'credentials.passwordResetToken': hashedToken,
      'credentials.passwordResetExpires': { $gt: Date.now() },
      isActive: true
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }

    // Update password
    user.credentials.password = password;
    user.credentials.passwordResetToken = undefined;
    user.credentials.passwordResetExpires = undefined;
    user.credentials.loginAttempts = 0;
    user.credentials.lockedUntil = undefined;

    await user.save();

    logger.info(`Password reset successful for user: ${user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Password reset successful'
    });

  } catch (error) {
    logger.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get Current User
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const organization = await Organization.findByOrganizationId(req.user.organizationId);

    res.json({
      success: true,
      data: {
        user: {
          userId: req.user.userId,
          name: req.user.fullName,
          email: req.user.personalInfo.email,
          role: req.user.role,
          permissions: req.user.permissions,
          organizationId: req.user.organizationId,
          branchIds: req.user.branchIds,
          preferences: req.user.preferences,
          lastLogin: req.user.lastLogin
        },
        organization: organization ? {
          organizationId: organization.organizationId,
          name: organization.name,
          branches: organization.branches,
          subscription: organization.subscription,
          settings: organization.settings
        } : null
      }
    });

  } catch (error) {
    logger.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;