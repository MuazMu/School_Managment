const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const crypto = require('crypto');

const User = require('../models/User');
const Organization = require('../models/Organization');
const { roleMiddleware, permissionMiddleware } = require('../middleware/auth');
const SecurityUtils = require('../utils/security');
const dbOptimizer = require('../utils/dbOptimizer');
const logger = require('../utils/logger');
const emailService = require('../services/emailService');

const router = express.Router();

// GET /api/users - List users with filters and pagination
router.get('/', [
  roleMiddleware(['super_admin', 'admin']),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('search').optional().trim(),
  query('role').optional().isIn(['super_admin', 'admin', 'teacher', 'student', 'parent', 'staff']),
  query('status').optional().isIn(['active', 'inactive', 'pending', 'suspended']),
  query('branchId').optional().trim()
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
      page = 1,
      limit = 20,
      search,
      role,
      status = 'active',
      branchId
    } = req.query;

    // Build query
    let query = {
      organizationId: req.organizationId,
      status
    };

    // Add role filter
    if (role) {
      query.role = role;
    }

    // Add branch filter
    if (branchId) {
      query.branchIds = branchId;
    }

    // Add search functionality
    if (search) {
      const searchRegex = new RegExp(SecurityUtils.sanitizeInput(search), 'i');
      query.$or = [
        { 'personalInfo.firstName': searchRegex },
        { 'personalInfo.lastName': searchRegex },
        { 'personalInfo.email': searchRegex },
        { userId: searchRegex },
        { uniqueId: searchRegex }
      ];
    }

    // Sanitize query
    query = SecurityUtils.sanitizeMongoQuery(query);

    // Check cache first
    const cacheKey = dbOptimizer.generateCacheKey(
      'users',
      req.organizationId,
      JSON.stringify({ query, page, limit })
    );

    const cachedResult = await dbOptimizer.get(cacheKey);
    if (cachedResult) {
      return res.json({
        success: true,
        data: cachedResult
      });
    }

    // Execute query with optimization
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { role: 1, 'personalInfo.firstName': 1, createdAt: -1 },
      select: '-credentials.password -credentials.passwordResetToken -invitationInfo.inviteToken'
    };

    const users = await dbOptimizer.buildOptimizedQuery(User, query, options);
    const total = await User.countDocuments(query);

    const result = {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    };

    // Cache the result for 5 minutes
    await dbOptimizer.set(cacheKey, result, 300);

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/users/:id - Get single user
router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid user ID')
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

    const userId = req.params.id;

    // Check if user has permission to view this user
    if (req.user._id.toString() !== userId && !['super_admin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check cache first
    const cacheKey = dbOptimizer.generateUserCacheKey(req.organizationId, userId);
    const cachedUser = await dbOptimizer.get(cacheKey);

    if (cachedUser) {
      return res.json({
        success: true,
        data: cachedUser
      });
    }

    const user = await User.findOne({
      _id: userId,
      organizationId: req.organizationId
    }).select('-credentials.password -credentials.passwordResetToken -invitationInfo.inviteToken').lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Cache the result for 10 minutes
    await dbOptimizer.set(cacheKey, user, 600);

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    logger.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/users - Create new user
router.post('/', [
  roleMiddleware(['super_admin', 'admin']),
  body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),
  body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('role').isIn(['admin', 'teacher', 'student', 'parent', 'staff']).withMessage('Valid role required'),
  body('branchIds').isArray({ min: 1 }).withMessage('At least one branch required'),
  body('phone').optional().isMobilePhone().withMessage('Valid phone number required'),
  body('dateOfBirth').optional().isISO8601().withMessage('Valid date of birth required'),
  body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Valid gender required')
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
      firstName,
      lastName,
      email,
      role,
      branchIds,
      phone,
      dateOfBirth,
      gender,
      address,
      permissions
    } = req.body;

    // Sanitize all inputs
    const sanitizedData = {
      firstName: SecurityUtils.sanitizeInput(firstName),
      lastName: SecurityUtils.sanitizeInput(lastName),
      email: SecurityUtils.sanitizeInput(email),
      role: SecurityUtils.sanitizeInput(role),
      branchIds: branchIds.map(id => SecurityUtils.sanitizeInput(id)),
      phone: phone ? SecurityUtils.sanitizeInput(phone) : null,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      gender: gender ? SecurityUtils.sanitizeInput(gender) : null
    };

    // Check if email already exists
    const existingUser = await User.findOne({
      'personalInfo.email': sanitizedData.email,
      organizationId: req.organizationId
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email address is already in use'
      });
    }

    // Validate branch access
    const organization = await Organization.findByOrganizationId(req.organizationId);
    const validBranches = sanitizedData.branchIds.filter(branchId =>
      organization.branches.some(branch => branch.branchId === branchId && branch.isActive)
    );

    if (validBranches.length !== sanitizedData.branchIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more invalid branch IDs'
      });
    }

    // Check subscription limits for certain roles
    if (['teacher', 'student'].includes(sanitizedData.role)) {
      const currentCount = await User.countDocuments({
        organizationId: req.organizationId,
        role: sanitizedData.role,
        status: 'active'
      });

      const maxAllowed = sanitizedData.role === 'teacher' ?
        organization.subscription.maxTeachers :
        organization.subscription.maxStudents;

      if (currentCount >= maxAllowed) {
        return res.status(403).json({
          success: false,
          message: `Maximum ${sanitizedData.role} limit (${maxAllowed}) reached for current subscription plan`,
          code: 'SUBSCRIPTION_LIMIT_EXCEEDED'
        });
      }
    }

    // Generate unique IDs
    const userCount = await User.countDocuments({ organizationId: req.organizationId });
    const userId = `${req.organizationId}_${sanitizedData.role.toUpperCase()}_${String(userCount + 1).padStart(4, '0')}`;

    // Generate unique ID based on role
    const rolePrefix = {
      'admin': 'AD',
      'teacher': 'T',
      'student': 'S',
      'parent': 'P',
      'staff': 'ST'
    };

    const prefix = rolePrefix[sanitizedData.role];
    const year = new Date().getFullYear();
    const uniqueId = `${req.organizationId.substring(0, 3)}-${prefix}-${year}-${String(userCount + 1).padStart(4, '0')}`;

    // Set default permissions based on role
    const defaultPermissions = {
      'admin': ['manage_users', 'manage_students', 'manage_teachers', 'view_reports', 'manage_settings'],
      'teacher': ['view_students', 'manage_grades', 'manage_attendance', 'view_schedule'],
      'student': ['view_grades', 'view_attendance', 'view_schedule', 'submit_assignments'],
      'parent': ['view_child_info', 'view_grades', 'view_attendance', 'communicate_teacher'],
      'staff': ['manage_inventory', 'view_reports']
    };

    // Generate secure temporary password
    const tempPassword = crypto.randomBytes(12).toString('base64').slice(0, 12) + '!';

    // Create user
    const user = new User({
      userId,
      organizationId: req.organizationId,
      branchIds: sanitizedData.branchIds,
      role: sanitizedData.role,
      personalInfo: {
        firstName: sanitizedData.firstName,
        lastName: sanitizedData.lastName,
        email: sanitizedData.email,
        phone: sanitizedData.phone,
        dateOfBirth: sanitizedData.dateOfBirth,
        gender: sanitizedData.gender,
        address: address ? {
          street: SecurityUtils.sanitizeInput(address.street || ''),
          city: SecurityUtils.sanitizeInput(address.city || ''),
          state: SecurityUtils.sanitizeInput(address.state || ''),
          zipCode: SecurityUtils.sanitizeInput(address.zipCode || ''),
          country: SecurityUtils.sanitizeInput(address.country || '')
        } : null
      },
      uniqueId,
      credentials: {
        password: tempPassword
      },
      permissions: permissions || defaultPermissions[sanitizedData.role] || [],
      status: 'active',
      invitationInfo: {
        invitedBy: req.user._id,
        inviteAccepted: true,
        acceptedAt: new Date()
      }
    });

    await user.save();

    // Invalidate cache
    await dbOptimizer.invalidateUserCache(req.organizationId, user._id);

    // Send welcome email with login credentials
    try {
      if (emailService && emailService.sendWelcomeEmail) {
        await emailService.sendWelcomeEmail(sanitizedData.email, {
          organizationName: organization.name,
          userName: `${sanitizedData.firstName} ${sanitizedData.lastName}`,
          userId: user.userId,
          tempPassword: tempPassword,
          role: sanitizedData.role
        });
      }
    } catch (emailError) {
      logger.error('Failed to send welcome email:', emailError);
    }

    logger.info(`User created: ${userId} (${sanitizedData.role}) by ${req.user.personalInfo.email}`);

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        userId: user.userId,
        uniqueId: user.uniqueId,
        tempPassword // In production, this should not be returned
      }
    });

  } catch (error) {
    logger.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PUT /api/users/:id - Update user
router.put('/:id', [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().isMobilePhone(),
  body('branchIds').optional().isArray(),
  body('status').optional().isIn(['active', 'inactive', 'suspended']),
  body('permissions').optional().isArray()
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

    const userId = req.params.id;

    // Check permissions
    const canUpdate = req.user._id.toString() === userId ||
      ['super_admin', 'admin'].includes(req.user.role);

    if (!canUpdate) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const user = await User.findOne({
      _id: userId,
      organizationId: req.organizationId
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent non-super-admin from modifying super-admin users
    if (user.role === 'super_admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot modify super admin user'
      });
    }

    // Sanitize update data
    const updateData = SecurityUtils.sanitizeMongoQuery(req.body);

    // Check if email is being changed and if it's unique
    if (updateData.email && updateData.email !== user.personalInfo.email) {
      const existingUser = await User.findOne({
        'personalInfo.email': updateData.email,
        organizationId: req.organizationId,
        _id: { $ne: userId }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email address is already in use'
        });
      }
    }

    // Update personal info
    if (updateData.firstName) user.personalInfo.firstName = updateData.firstName;
    if (updateData.lastName) user.personalInfo.lastName = updateData.lastName;
    if (updateData.email) user.personalInfo.email = updateData.email;
    if (updateData.phone) user.personalInfo.phone = updateData.phone;
    if (updateData.dateOfBirth) user.personalInfo.dateOfBirth = new Date(updateData.dateOfBirth);
    if (updateData.gender) user.personalInfo.gender = updateData.gender;

    // Update address if provided
    if (updateData.address) {
      user.personalInfo.address = {
        street: SecurityUtils.sanitizeInput(updateData.address.street || ''),
        city: SecurityUtils.sanitizeInput(updateData.address.city || ''),
        state: SecurityUtils.sanitizeInput(updateData.address.state || ''),
        zipCode: SecurityUtils.sanitizeInput(updateData.address.zipCode || ''),
        country: SecurityUtils.sanitizeInput(updateData.address.country || '')
      };
    }

    // Only admins can update certain fields
    if (['super_admin', 'admin'].includes(req.user.role)) {
      if (updateData.branchIds) {
        // Validate branch IDs
        const organization = await Organization.findByOrganizationId(req.organizationId);
        const validBranches = updateData.branchIds.filter(branchId =>
          organization.branches.some(branch => branch.branchId === branchId && branch.isActive)
        );

        if (validBranches.length === updateData.branchIds.length) {
          user.branchIds = updateData.branchIds;
        } else {
          return res.status(400).json({
            success: false,
            message: 'One or more invalid branch IDs'
          });
        }
      }

      if (updateData.status) {
        user.status = updateData.status;
      }

      if (updateData.permissions) {
        user.permissions = updateData.permissions;
      }
    }

    // Update preferences if provided
    if (updateData.preferences) {
      Object.assign(user.preferences, updateData.preferences);
    }

    await user.save();

    // Invalidate cache
    await dbOptimizer.invalidateUserCache(req.organizationId, userId);

    logger.info(`User updated: ${user.userId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'User updated successfully'
    });

  } catch (error) {
    logger.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/users/:id/reset-password - Reset user password
router.post('/:id/reset-password', [
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId().withMessage('Invalid user ID')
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

    const userId = req.params.id;

    const user = await User.findOne({
      _id: userId,
      organizationId: req.organizationId
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate new temporary password
    const tempPassword = crypto.randomBytes(12).toString('base64').slice(0, 12) + '!';

    // Update password
    user.credentials.password = tempPassword;
    user.credentials.lastPasswordChange = new Date();
    user.credentials.loginAttempts = 0;
    user.credentials.lockedUntil = undefined;

    await user.save();

    // Send password reset email
    try {
      if (emailService && emailService.sendPasswordResetEmail) {
        await emailService.sendPasswordResetEmail(user.personalInfo.email, {
          name: user.fullName,
          tempPassword: tempPassword,
          organizationName: req.organization?.name || 'School Management Platform'
        });
      }
    } catch (emailError) {
      logger.error('Failed to send password reset email:', emailError);
    }

    // Invalidate cache
    await dbOptimizer.invalidateUserCache(req.organizationId, userId);

    logger.info(`Password reset for user: ${user.userId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Password reset successfully',
      data: {
        tempPassword // In production, this should not be returned
      }
    });

  } catch (error) {
    logger.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/users/invite - Send user invitation
router.post('/invite', [
  roleMiddleware(['super_admin', 'admin']),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('role').isIn(['admin', 'teacher', 'student', 'parent', 'staff']).withMessage('Valid role required'),
  body('branchIds').isArray({ min: 1 }).withMessage('At least one branch required'),
  body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name required'),
  body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name required')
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

    const { email, role, branchIds, firstName, lastName } = req.body;

    // Sanitize inputs
    const sanitizedData = {
      email: SecurityUtils.sanitizeInput(email),
      role: SecurityUtils.sanitizeInput(role),
      branchIds: branchIds.map(id => SecurityUtils.sanitizeInput(id)),
      firstName: SecurityUtils.sanitizeInput(firstName),
      lastName: SecurityUtils.sanitizeInput(lastName)
    };

    // Check if email already exists
    const existingUser = await User.findOne({
      'personalInfo.email': sanitizedData.email,
      organizationId: req.organizationId
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email address is already in use'
      });
    }

    // Generate invitation token
    const inviteToken = crypto.randomBytes(32).toString('hex');
    const inviteExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Create pending user
    const userCount = await User.countDocuments({ organizationId: req.organizationId });
    const userId = `${req.organizationId}_${sanitizedData.role.toUpperCase()}_${String(userCount + 1).padStart(4, '0')}`;

    const user = new User({
      userId,
      organizationId: req.organizationId,
      branchIds: sanitizedData.branchIds,
      role: sanitizedData.role,
      personalInfo: {
        firstName: sanitizedData.firstName,
        lastName: sanitizedData.lastName,
        email: sanitizedData.email
      },
      uniqueId: `${req.organizationId.substring(0, 3)}-${sanitizedData.role.toUpperCase()}-PENDING`,
      credentials: {
        password: 'PENDING' // Will be set when invitation is accepted
      },
      status: 'pending',
      invitationInfo: {
        invitedBy: req.user._id,
        inviteToken,
        inviteExpiry,
        inviteAccepted: false
      }
    });

    await user.save();

    // Send invitation email
    try {
      if (emailService && emailService.sendInvitationEmail) {
        await emailService.sendInvitationEmail(sanitizedData.email, {
          organizationName: req.organization?.name || 'School Management Platform',
          inviterName: req.user.fullName,
          role: sanitizedData.role,
          inviteToken,
          inviteUrl: `${process.env.FRONTEND_URL}/invite/${inviteToken}`
        });
      }
    } catch (emailError) {
      logger.error('Failed to send invitation email:', emailError);
      // Delete the user if email fails
      await User.findByIdAndDelete(user._id);

      return res.status(500).json({
        success: false,
        message: 'Failed to send invitation email'
      });
    }

    logger.info(`User invitation sent: ${sanitizedData.email} (${sanitizedData.role}) by ${req.user.personalInfo.email}`);

    res.status(201).json({
      success: true,
      message: 'User invitation sent successfully',
      data: {
        userId: user.userId,
        inviteExpiry
      }
    });

  } catch (error) {
    logger.error('Send invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// DELETE /api/users/:id - Deactivate user
router.delete('/:id', [
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId().withMessage('Invalid user ID')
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

    const userId = req.params.id;

    const user = await User.findOne({
      _id: userId,
      organizationId: req.organizationId
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent deletion of super admin by non-super admin
    if (user.role === 'super_admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot deactivate super admin user'
      });
    }

    // Prevent self-deletion
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate your own account'
      });
    }

    // Soft delete - change status instead of actually deleting
    user.status = 'inactive';
    user.isActive = false;
    await user.save();

    // Invalidate cache
    await dbOptimizer.invalidateUserCache(req.organizationId, userId);

    logger.info(`User deactivated: ${user.userId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'User deactivated successfully'
    });

  } catch (error) {
    logger.error('Deactivate user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/users/:id/permissions - Get user permissions
router.get('/:id/permissions', [
  param('id').isMongoId().withMessage('Invalid user ID')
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

    const userId = req.params.id;

    // Check if user can view permissions
    const canView = req.user._id.toString() === userId ||
      ['super_admin', 'admin'].includes(req.user.role);

    if (!canView) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const user = await User.findOne({
      _id: userId,
      organizationId: req.organizationId
    }).select('role permissions status').lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: {
        role: user.role,
        permissions: user.permissions,
        status: user.status
      }
    });

  } catch (error) {
    logger.error('Get user permissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;