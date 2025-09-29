const Organization = require('../models/Organization');
const logger = require('../utils/logger');

const tenantMiddleware = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required for tenant access.'
      });
    }

    const organizationId = req.user.organizationId;

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: 'User is not associated with any organization.'
      });
    }

    const organization = await Organization.findByOrganizationId(organizationId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found or inactive.'
      });
    }

    if (!organization.isSubscriptionActive) {
      return res.status(403).json({
        success: false,
        message: 'Organization subscription is expired or inactive.',
        code: 'SUBSCRIPTION_EXPIRED'
      });
    }

    req.organization = organization;
    req.organizationId = organizationId;

    const branchId = req.headers['x-branch-id'] || req.query.branchId || req.body.branchId;

    if (branchId) {
      const branch = organization.getBranchById(branchId);

      if (!branch || !branch.isActive) {
        return res.status(404).json({
          success: false,
          message: 'Branch not found or inactive.'
        });
      }

      if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
        if (!req.user.branchIds.includes(branchId)) {
          return res.status(403).json({
            success: false,
            message: 'Access denied to this branch.'
          });
        }
      }

      req.branch = branch;
      req.branchId = branchId;
    }

    next();
  } catch (error) {
    logger.error('Tenant middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during tenant validation.'
    });
  }
};

const enforceTenantIsolation = (Model) => {
  return (req, res, next) => {
    const originalFind = Model.find;
    const originalFindOne = Model.findOne;
    const originalFindOneAndUpdate = Model.findOneAndUpdate;
    const originalFindOneAndDelete = Model.findOneAndDelete;
    const originalUpdateMany = Model.updateMany;
    const originalDeleteMany = Model.deleteMany;

    Model.find = function(filter = {}, ...args) {
      if (req.organizationId) {
        filter.organizationId = req.organizationId;
      }
      return originalFind.call(this, filter, ...args);
    };

    Model.findOne = function(filter = {}, ...args) {
      if (req.organizationId) {
        filter.organizationId = req.organizationId;
      }
      return originalFindOne.call(this, filter, ...args);
    };

    Model.findOneAndUpdate = function(filter = {}, update, ...args) {
      if (req.organizationId) {
        filter.organizationId = req.organizationId;
      }
      return originalFindOneAndUpdate.call(this, filter, update, ...args);
    };

    Model.findOneAndDelete = function(filter = {}, ...args) {
      if (req.organizationId) {
        filter.organizationId = req.organizationId;
      }
      return originalFindOneAndDelete.call(this, filter, ...args);
    };

    Model.updateMany = function(filter = {}, update, ...args) {
      if (req.organizationId) {
        filter.organizationId = req.organizationId;
      }
      return originalUpdateMany.call(this, filter, update, ...args);
    };

    Model.deleteMany = function(filter = {}, ...args) {
      if (req.organizationId) {
        filter.organizationId = req.organizationId;
      }
      return originalDeleteMany.call(this, filter, ...args);
    };

    res.on('finish', () => {
      Model.find = originalFind;
      Model.findOne = originalFindOne;
      Model.findOneAndUpdate = originalFindOneAndUpdate;
      Model.findOneAndDelete = originalFindOneAndDelete;
      Model.updateMany = originalUpdateMany;
      Model.deleteMany = originalDeleteMany;
    });

    next();
  };
};

const branchFilterMiddleware = (req, res, next) => {
  if (req.branchId) {
    const originalFind = req.Model?.find || (() => {});
    const originalFindOne = req.Model?.findOne || (() => {});

    if (req.Model?.find) {
      req.Model.find = function(filter = {}, ...args) {
        filter.branchId = req.branchId;
        return originalFind.call(this, filter, ...args);
      };
    }

    if (req.Model?.findOne) {
      req.Model.findOne = function(filter = {}, ...args) {
        filter.branchId = req.branchId;
        return originalFindOne.call(this, filter, ...args);
      };
    }

    res.on('finish', () => {
      if (req.Model) {
        req.Model.find = originalFind;
        req.Model.findOne = originalFindOne;
      }
    });
  }

  next();
};

const validateTenantLimits = (limitType) => {
  return async (req, res, next) => {
    try {
      if (!req.organization) {
        return res.status(400).json({
          success: false,
          message: 'Organization context required.'
        });
      }

      const limits = req.organization.subscription;
      let currentCount = 0;
      let maxAllowed = 0;

      switch (limitType) {
        case 'students':
          const Student = require('../models/Student');
          currentCount = await Student.countDocuments({
            organizationId: req.organizationId,
            status: 'active'
          });
          maxAllowed = limits.maxStudents;
          break;

        case 'teachers':
          const User = require('../models/User');
          currentCount = await User.countDocuments({
            organizationId: req.organizationId,
            role: 'teacher',
            status: 'active'
          });
          maxAllowed = limits.maxTeachers;
          break;

        case 'branches':
          currentCount = req.organization.activeBranches.length;
          maxAllowed = limits.maxBranches;
          break;

        default:
          return next();
      }

      if (currentCount >= maxAllowed && req.method === 'POST') {
        return res.status(403).json({
          success: false,
          message: `Maximum ${limitType} limit (${maxAllowed}) reached for current subscription plan.`,
          code: 'SUBSCRIPTION_LIMIT_EXCEEDED',
          details: {
            current: currentCount,
            maximum: maxAllowed,
            type: limitType
          }
        });
      }

      req.tenantLimits = {
        [limitType]: {
          current: currentCount,
          maximum: maxAllowed,
          remaining: maxAllowed - currentCount
        }
      };

      next();
    } catch (error) {
      logger.error('Tenant limits validation error:', error);
      res.status(500).json({
        success: false,
        message: 'Error validating tenant limits.'
      });
    }
  };
};

module.exports = {
  tenantMiddleware,
  enforceTenantIsolation,
  branchFilterMiddleware,
  validateTenantLimits
};