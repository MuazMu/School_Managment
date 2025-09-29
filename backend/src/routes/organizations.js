const express = require('express');
const { body, param, validationResult } = require('express-validator');

const Organization = require('../models/Organization');
const User = require('../models/User');
const { roleMiddleware } = require('../middleware/auth');
const SecurityUtils = require('../utils/security');
const dbOptimizer = require('../utils/dbOptimizer');
const logger = require('../utils/logger');

const router = express.Router();

// GET /api/organizations/:orgId - Get organization details
router.get('/:orgId', [
  param('orgId').trim().notEmpty().withMessage('Organization ID is required')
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

    const { orgId } = req.params;

    // Check if user has access to this organization
    if (req.user.organizationId !== orgId && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this organization'
      });
    }

    // Check cache first
    const cacheKey = dbOptimizer.generateCacheKey('organization', orgId);
    const cachedOrg = await dbOptimizer.get(cacheKey);

    if (cachedOrg) {
      return res.json({
        success: true,
        data: cachedOrg
      });
    }

    const organization = await Organization.findByOrganizationId(orgId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Remove sensitive information
    const orgData = {
      organizationId: organization.organizationId,
      name: organization.name,
      branches: organization.branches,
      subscription: organization.subscription,
      settings: organization.settings,
      isSubscriptionActive: organization.isSubscriptionActive,
      activeBranches: organization.activeBranches,
      createdAt: organization.createdAt
    };

    // Cache for 30 minutes
    await dbOptimizer.set(cacheKey, orgData, 1800);

    res.json({
      success: true,
      data: orgData
    });

  } catch (error) {
    logger.error('Get organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PUT /api/organizations/:orgId - Update organization details
router.put('/:orgId', [
  roleMiddleware(['super_admin', 'admin']),
  param('orgId').trim().notEmpty().withMessage('Organization ID is required'),
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('settings.theme.primaryColor').optional().isHexColor().withMessage('Valid hex color required'),
  body('settings.theme.secondaryColor').optional().isHexColor().withMessage('Valid hex color required'),
  body('settings.timezone').optional().trim(),
  body('settings.preferences.currency').optional().trim().isLength({ min: 3, max: 3 }),
  body('settings.preferences.dateFormat').optional().trim()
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

    const { orgId } = req.params;

    // Check if user has access to this organization
    if (req.user.organizationId !== orgId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this organization'
      });
    }

    const organization = await Organization.findByOrganizationId(orgId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Sanitize and update fields
    const updateData = SecurityUtils.sanitizeMongoQuery(req.body);

    // Handle nested settings updates
    if (updateData.settings) {
      if (updateData.settings.theme) {
        Object.assign(organization.settings.theme, updateData.settings.theme);
      }
      if (updateData.settings.preferences) {
        Object.assign(organization.settings.preferences, updateData.settings.preferences);
      }
      if (updateData.settings.timezone) {
        organization.settings.timezone = updateData.settings.timezone;
      }
      delete updateData.settings;
    }

    // Update other fields
    Object.assign(organization, updateData);

    await organization.save();

    // Invalidate cache
    await dbOptimizer.del(dbOptimizer.generateCacheKey('organization', orgId));

    logger.info(`Organization updated: ${orgId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Organization updated successfully'
    });

  } catch (error) {
    logger.error('Update organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/organizations/:orgId/branches - Add new branch
router.post('/:orgId/branches', [
  roleMiddleware(['super_admin', 'admin']),
  param('orgId').trim().notEmpty().withMessage('Organization ID is required'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Branch name must be 2-100 characters'),
  body('address.street').optional().trim(),
  body('address.city').trim().isLength({ min: 2, max: 50 }).withMessage('City is required'),
  body('address.state').optional().trim(),
  body('address.zipCode').optional().trim(),
  body('address.country').trim().isLength({ min: 2, max: 50 }).withMessage('Country is required'),
  body('contact.phone').optional().isMobilePhone().withMessage('Valid phone number required'),
  body('contact.email').optional().isEmail().normalizeEmail().withMessage('Valid email required'),
  body('contact.website').optional().isURL().withMessage('Valid website URL required')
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

    const { orgId } = req.params;

    // Check if user has access to this organization
    if (req.user.organizationId !== orgId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this organization'
      });
    }

    const organization = await Organization.findByOrganizationId(orgId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Check subscription limits
    if (organization.branches.length >= organization.subscription.maxBranches) {
      return res.status(403).json({
        success: false,
        message: 'Maximum branch limit reached for current subscription plan',
        code: 'SUBSCRIPTION_LIMIT_EXCEEDED'
      });
    }

    // Sanitize branch data
    const branchData = {
      name: SecurityUtils.sanitizeInput(req.body.name),
      address: {
        street: req.body.address?.street ? SecurityUtils.sanitizeInput(req.body.address.street) : '',
        city: SecurityUtils.sanitizeInput(req.body.address.city),
        state: req.body.address?.state ? SecurityUtils.sanitizeInput(req.body.address.state) : '',
        zipCode: req.body.address?.zipCode ? SecurityUtils.sanitizeInput(req.body.address.zipCode) : '',
        country: SecurityUtils.sanitizeInput(req.body.address.country)
      },
      contact: {
        phone: req.body.contact?.phone ? SecurityUtils.sanitizeInput(req.body.contact.phone) : '',
        email: req.body.contact?.email ? SecurityUtils.sanitizeInput(req.body.contact.email) : '',
        website: req.body.contact?.website ? SecurityUtils.sanitizeInput(req.body.contact.website) : ''
      }
    };

    // Add branch using the organization method
    const newBranch = organization.addBranch(branchData);
    await organization.save();

    // Invalidate cache
    await dbOptimizer.del(dbOptimizer.generateCacheKey('organization', orgId));

    logger.info(`Branch added: ${newBranch.branchId} to organization ${orgId} by ${req.user.personalInfo.email}`);

    res.status(201).json({
      success: true,
      message: 'Branch added successfully',
      data: {
        branchId: newBranch.branchId,
        branch: newBranch
      }
    });

  } catch (error) {
    logger.error('Add branch error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PUT /api/organizations/:orgId/branches/:branchId - Update branch
router.put('/:orgId/branches/:branchId', [
  roleMiddleware(['super_admin', 'admin']),
  param('orgId').trim().notEmpty().withMessage('Organization ID is required'),
  param('branchId').trim().notEmpty().withMessage('Branch ID is required'),
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('address').optional().isObject(),
  body('contact').optional().isObject(),
  body('isActive').optional().isBoolean()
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

    const { orgId, branchId } = req.params;

    // Check if user has access to this organization
    if (req.user.organizationId !== orgId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this organization'
      });
    }

    const organization = await Organization.findByOrganizationId(orgId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Find branch
    const branch = organization.getBranchById(branchId);

    if (!branch) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    // Sanitize and update branch data
    const updateData = SecurityUtils.sanitizeMongoQuery(req.body);

    if (updateData.name) {
      branch.name = updateData.name;
    }

    if (updateData.address) {
      Object.assign(branch.address, updateData.address);
    }

    if (updateData.contact) {
      Object.assign(branch.contact, updateData.contact);
    }

    if (typeof updateData.isActive === 'boolean') {
      branch.isActive = updateData.isActive;
    }

    await organization.save();

    // Invalidate cache
    await dbOptimizer.del(dbOptimizer.generateCacheKey('organization', orgId));

    logger.info(`Branch updated: ${branchId} in organization ${orgId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Branch updated successfully'
    });

  } catch (error) {
    logger.error('Update branch error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/organizations/:orgId/stats - Get organization statistics
router.get('/:orgId/stats', [
  roleMiddleware(['super_admin', 'admin']),
  param('orgId').trim().notEmpty().withMessage('Organization ID is required')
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

    const { orgId } = req.params;

    // Check if user has access to this organization
    if (req.user.organizationId !== orgId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this organization'
      });
    }

    // Check cache first
    const cacheKey = dbOptimizer.generateCacheKey('org_stats', orgId);
    const cachedStats = await dbOptimizer.get(cacheKey);

    if (cachedStats) {
      return res.json({
        success: true,
        data: cachedStats
      });
    }

    // Get organization details
    const organization = await Organization.findByOrganizationId(orgId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Get user statistics
    const userStats = await User.aggregate([
      {
        $match: {
          organizationId: orgId,
          isActive: true
        }
      },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get student statistics
    const Student = require('../models/Student');
    const studentStats = await Student.aggregate([
      {
        $match: {
          organizationId: orgId,
          status: 'active'
        }
      },
      {
        $group: {
          _id: {
            branchId: '$branchId',
            gradeLevel: '$currentGrade.gradeLevel'
          },
          count: { $sum: 1 }
        }
      }
    ]);

    // Get payment statistics
    const paymentStats = await Student.aggregate([
      {
        $match: {
          organizationId: orgId,
          status: 'active'
        }
      },
      { $unwind: '$feeRecords' },
      {
        $group: {
          _id: null,
          totalCollected: {
            $sum: {
              $subtract: ['$feeRecords.feeStructure.total', '$feeRecords.balance']
            }
          },
          totalPending: { $sum: '$feeRecords.balance' },
          totalStudentsWithPendingFees: {
            $sum: {
              $cond: [{ $gt: ['$feeRecords.balance', 0] }, 1, 0]
            }
          }
        }
      }
    ]);

    // Format user statistics
    const userCounts = userStats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {});

    // Format student statistics by branch
    const studentsByBranch = {};
    studentStats.forEach(stat => {
      const branchId = stat._id.branchId;
      if (!studentsByBranch[branchId]) {
        studentsByBranch[branchId] = {
          total: 0,
          byGrade: {}
        };
      }
      studentsByBranch[branchId].total += stat.count;
      studentsByBranch[branchId].byGrade[stat._id.gradeLevel] = stat.count;
    });

    const stats = {
      organization: {
        name: organization.name,
        totalBranches: organization.branches.length,
        activeBranches: organization.activeBranches.length,
        subscription: organization.subscription
      },
      users: {
        total: Object.values(userCounts).reduce((sum, count) => sum + count, 0),
        byRole: userCounts
      },
      students: {
        total: Object.values(studentsByBranch).reduce((sum, branch) => sum + branch.total, 0),
        byBranch: studentsByBranch
      },
      payments: paymentStats[0] || {
        totalCollected: 0,
        totalPending: 0,
        totalStudentsWithPendingFees: 0
      },
      lastUpdated: new Date()
    };

    // Cache for 15 minutes
    await dbOptimizer.set(cacheKey, stats, 900);

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    logger.error('Get organization stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/organizations/:orgId/settings - Update organization settings
router.post('/:orgId/settings', [
  roleMiddleware(['super_admin', 'admin']),
  param('orgId').trim().notEmpty().withMessage('Organization ID is required'),
  body('logo').optional().isURL().withMessage('Logo must be a valid URL'),
  body('theme.primaryColor').optional().isHexColor().withMessage('Primary color must be a valid hex color'),
  body('theme.secondaryColor').optional().isHexColor().withMessage('Secondary color must be a valid hex color'),
  body('timezone').optional().trim(),
  body('academicYear.startMonth').optional().isInt({ min: 1, max: 12 }),
  body('academicYear.endMonth').optional().isInt({ min: 1, max: 12 }),
  body('preferences.currency').optional().trim().isLength({ min: 3, max: 3 }),
  body('preferences.dateFormat').optional().trim(),
  body('preferences.enableNotifications').optional().isBoolean(),
  body('preferences.enableSMS').optional().isBoolean()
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

    const { orgId } = req.params;

    // Check if user has access to this organization
    if (req.user.organizationId !== orgId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this organization'
      });
    }

    const organization = await Organization.findByOrganizationId(orgId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Sanitize settings data
    const settingsData = SecurityUtils.sanitizeMongoQuery(req.body);

    // Update settings
    if (settingsData.logo) {
      organization.settings.logo = settingsData.logo;
    }

    if (settingsData.theme) {
      Object.assign(organization.settings.theme, settingsData.theme);
    }

    if (settingsData.timezone) {
      organization.settings.timezone = settingsData.timezone;
    }

    if (settingsData.academicYear) {
      Object.assign(organization.settings.academicYear, settingsData.academicYear);
    }

    if (settingsData.preferences) {
      Object.assign(organization.settings.preferences, settingsData.preferences);
    }

    await organization.save();

    // Invalidate cache
    await dbOptimizer.del(dbOptimizer.generateCacheKey('organization', orgId));

    logger.info(`Organization settings updated: ${orgId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: {
        settings: organization.settings
      }
    });

  } catch (error) {
    logger.error('Update organization settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/organizations/:orgId/subscription - Get subscription details
router.get('/:orgId/subscription', [
  roleMiddleware(['super_admin', 'admin']),
  param('orgId').trim().notEmpty().withMessage('Organization ID is required')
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

    const { orgId } = req.params;

    // Check if user has access to this organization
    if (req.user.organizationId !== orgId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this organization'
      });
    }

    const organization = await Organization.findByOrganizationId(orgId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Get current usage statistics
    const currentUsage = {
      students: await require('../models/Student').countDocuments({
        organizationId: orgId,
        status: 'active'
      }),
      teachers: await User.countDocuments({
        organizationId: orgId,
        role: 'teacher',
        status: 'active'
      }),
      branches: organization.activeBranches.length
    };

    const subscriptionData = {
      plan: organization.subscription.plan,
      status: organization.subscription.status,
      expiryDate: organization.subscription.expiryDate,
      isActive: organization.isSubscriptionActive,
      limits: {
        maxStudents: organization.subscription.maxStudents,
        maxTeachers: organization.subscription.maxTeachers,
        maxBranches: organization.subscription.maxBranches
      },
      currentUsage,
      utilization: {
        students: currentUsage.students / organization.subscription.maxStudents * 100,
        teachers: currentUsage.teachers / organization.subscription.maxTeachers * 100,
        branches: currentUsage.branches / organization.subscription.maxBranches * 100
      }
    };

    res.json({
      success: true,
      data: subscriptionData
    });

  } catch (error) {
    logger.error('Get subscription details error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;