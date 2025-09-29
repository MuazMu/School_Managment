const Permission = require('../models/Permission');
const Role = require('../models/Role');
const SystemLog = require('../models/SystemLog');

/**
 * Enhanced Role-Based Access Control (RBAC) Middleware
 *
 * This middleware provides comprehensive permission checking with:
 * - Fine-grained permission control
 * - Resource-level access control
 * - Context-based conditions
 * - Time-based access control
 * - Audit logging
 */

/**
 * Check if user has specific permission with optional conditions
 * @param {string} permissionName - Name of the permission to check
 * @param {string} action - Specific action to check (optional)
 * @param {Object} options - Additional options
 * @returns {Function} Express middleware function
 */
function requirePermission(permissionName, action = null, options = {}) {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      // Get user's role with populated permissions
      const userRole = await Role.findById(user.role)
        .populate('permissions.permission')
        .populate('inheritsFrom');

      if (!userRole || !userRole.isActive) {
        await logSecurityEvent(req, 'access_denied', 'Inactive or missing role', user);
        return res.status(403).json({
          success: false,
          message: 'Access denied: Invalid role'
        });
      }

      // Check if role is accessible at current time
      if (!userRole.isAccessibleAt()) {
        await logSecurityEvent(req, 'access_denied', 'Role not accessible at current time', user);
        return res.status(403).json({
          success: false,
          message: 'Access denied: Outside allowed access hours'
        });
      }

      // Check permission
      const hasPermission = await checkUserPermission(userRole, permissionName, action, {
        user,
        request: req,
        ...options.context
      });

      if (!hasPermission) {
        await logSecurityEvent(req, 'access_denied', `Missing permission: ${permissionName}`, user);
        return res.status(403).json({
          success: false,
          message: `Access denied: Missing permission '${permissionName}'`
        });
      }

      // Store role and permissions in request for later use
      req.userRole = userRole;
      req.userPermissions = await userRole.getAllPermissions();

      // Log successful access if enabled
      if (options.logAccess) {
        await logSecurityEvent(req, 'permission_granted', `Permission granted: ${permissionName}`, user);
      }

      next();
    } catch (error) {
      console.error('RBAC Permission Check Error:', error);
      await logSecurityEvent(req, 'system_error', `RBAC error: ${error.message}`, req.user);

      return res.status(500).json({
        success: false,
        message: 'Internal server error during permission check'
      });
    }
  };
}

/**
 * Check if user has access to specific resource
 * @param {string} resourceType - Type of resource (user, student, asset, etc.)
 * @param {string} resourceIdParam - Parameter name containing resource ID
 * @param {string} action - Action being performed
 * @param {Object} options - Additional options
 * @returns {Function} Express middleware function
 */
function requireResourceAccess(resourceType, resourceIdParam = 'id', action = 'read', options = {}) {
  return async (req, res, next) => {
    try {
      const user = req.user;
      const resourceId = req.params[resourceIdParam];

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      if (!resourceId) {
        return res.status(400).json({
          success: false,
          message: 'Resource ID is required'
        });
      }

      // Get user's role
      const userRole = req.userRole || await Role.findById(user.role)
        .populate('permissions.permission');

      if (!userRole) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Invalid role'
        });
      }

      // Get the resource
      const ResourceModel = getResourceModel(resourceType);
      if (!ResourceModel) {
        return res.status(400).json({
          success: false,
          message: 'Invalid resource type'
        });
      }

      const resource = await ResourceModel.findById(resourceId);
      if (!resource) {
        return res.status(404).json({
          success: false,
          message: 'Resource not found'
        });
      }

      // Check resource access
      const hasAccess = userRole.canAccessResource(resourceType, resource, user, action);

      if (!hasAccess) {
        await logSecurityEvent(req, 'access_denied',
          `Resource access denied: ${resourceType}:${resourceId}`, user);

        return res.status(403).json({
          success: false,
          message: 'Access denied: Insufficient permissions for this resource'
        });
      }

      // Store resource in request for later use
      req.resource = resource;

      next();
    } catch (error) {
      console.error('RBAC Resource Access Error:', error);
      await logSecurityEvent(req, 'system_error',
        `Resource access error: ${error.message}`, req.user);

      return res.status(500).json({
        success: false,
        message: 'Internal server error during resource access check'
      });
    }
  };
}

/**
 * Check multiple permissions (AND logic)
 * @param {Array} permissions - Array of permission names or objects
 * @param {Object} options - Additional options
 * @returns {Function} Express middleware function
 */
function requireAllPermissions(permissions, options = {}) {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userRole = req.userRole || await Role.findById(user.role)
        .populate('permissions.permission');

      if (!userRole) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Invalid role'
        });
      }

      // Check all permissions
      for (const permission of permissions) {
        const permName = typeof permission === 'string' ? permission : permission.name;
        const action = typeof permission === 'object' ? permission.action : null;

        const hasPermission = await checkUserPermission(userRole, permName, action, {
          user,
          request: req,
          ...options.context
        });

        if (!hasPermission) {
          await logSecurityEvent(req, 'access_denied',
            `Missing required permission: ${permName}`, user);

          return res.status(403).json({
            success: false,
            message: `Access denied: Missing permission '${permName}'`
          });
        }
      }

      req.userRole = userRole;
      next();
    } catch (error) {
      console.error('RBAC Multiple Permissions Error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error during permission check'
      });
    }
  };
}

/**
 * Check any of the provided permissions (OR logic)
 * @param {Array} permissions - Array of permission names
 * @param {Object} options - Additional options
 * @returns {Function} Express middleware function
 */
function requireAnyPermission(permissions, options = {}) {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userRole = req.userRole || await Role.findById(user.role)
        .populate('permissions.permission');

      if (!userRole) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Invalid role'
        });
      }

      // Check any permission
      let hasAnyPermission = false;
      let grantedPermission = null;

      for (const permission of permissions) {
        const permName = typeof permission === 'string' ? permission : permission.name;
        const action = typeof permission === 'object' ? permission.action : null;

        const hasPermission = await checkUserPermission(userRole, permName, action, {
          user,
          request: req,
          ...options.context
        });

        if (hasPermission) {
          hasAnyPermission = true;
          grantedPermission = permName;
          break;
        }
      }

      if (!hasAnyPermission) {
        await logSecurityEvent(req, 'access_denied',
          `Missing any required permission: ${permissions.join(', ')}`, user);

        return res.status(403).json({
          success: false,
          message: 'Access denied: Missing required permissions'
        });
      }

      req.userRole = userRole;
      req.grantedPermission = grantedPermission;
      next();
    } catch (error) {
      console.error('RBAC Any Permission Error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error during permission check'
      });
    }
  };
}

/**
 * Check if user has minimum role level
 * @param {number} minLevel - Minimum role level required
 * @returns {Function} Express middleware function
 */
function requireMinimumLevel(minLevel) {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userRole = req.userRole || await Role.findById(user.role);

      if (!userRole || userRole.level < minLevel) {
        await logSecurityEvent(req, 'access_denied',
          `Insufficient role level: ${userRole?.level || 0} < ${minLevel}`, user);

        return res.status(403).json({
          success: false,
          message: 'Access denied: Insufficient role level'
        });
      }

      req.userRole = userRole;
      next();
    } catch (error) {
      console.error('RBAC Level Check Error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error during level check'
      });
    }
  };
}

/**
 * Simple role-based middleware (backward compatibility)
 * @param {Array} allowedRoles - Array of allowed role names
 * @returns {Function} Express middleware function
 */
function requireRole(allowedRoles = []) {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (!user || !user.role) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      // Handle both role name string and role object
      const userRoleName = typeof user.role === 'string' ? user.role : user.role.name;

      if (!allowedRoles.includes(userRoleName)) {
        await logSecurityEvent(req, 'access_denied',
          `Role not allowed: ${userRoleName}`, user);

        return res.status(403).json({
          success: false,
          message: 'Access denied: Insufficient role'
        });
      }

      next();
    } catch (error) {
      console.error('RBAC Role Check Error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error during role check'
      });
    }
  };
}

// Helper Functions

/**
 * Check if user has specific permission
 * @param {Object} userRole - User's role object
 * @param {string} permissionName - Permission name to check
 * @param {string} action - Specific action
 * @param {Object} context - Context for evaluation
 * @returns {boolean} Whether user has permission
 */
async function checkUserPermission(userRole, permissionName, action, context) {
  // Get all permissions (including inherited)
  const allPermissions = await userRole.getAllPermissions();

  const permission = allPermissions.get(permissionName);
  if (!permission) return false;

  // Check if permission is granted
  if (!permission.granted) return false;

  // Check if action is allowed
  if (action && !permission.permission.hasAction(action)) return false;

  // Check permission conditions
  if (permission.conditions && permission.conditions.length > 0) {
    return evaluateConditions(permission.conditions, context);
  }

  // Check resource access if applicable
  if (context.resource) {
    return permission.permission.canAccess(context.resource, context.user, context);
  }

  return true;
}

/**
 * Evaluate permission conditions
 * @param {Array} conditions - Array of conditions to evaluate
 * @param {Object} context - Context object
 * @returns {boolean} Whether conditions are met
 */
function evaluateConditions(conditions, context) {
  return conditions.every(condition => {
    const value = getNestedValue(context, condition.field);

    switch (condition.operator) {
      case 'equals':
        return value === condition.value;
      case 'not_equals':
        return value !== condition.value;
      case 'in':
        return Array.isArray(condition.value) && condition.value.includes(value);
      case 'not_in':
        return Array.isArray(condition.value) && !condition.value.includes(value);
      case 'contains':
        return value && value.includes(condition.value);
      case 'greater_than':
        return value > condition.value;
      case 'less_than':
        return value < condition.value;
      default:
        return false;
    }
  });
}

/**
 * Get nested object value by path
 * @param {Object} obj - Object to search
 * @param {string} path - Dot-separated path
 * @returns {any} Value at path
 */
function getNestedValue(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

/**
 * Get Mongoose model for resource type
 * @param {string} resourceType - Type of resource
 * @returns {Object} Mongoose model
 */
function getResourceModel(resourceType) {
  const mongoose = require('mongoose');

  const modelMap = {
    'user': 'User',
    'student': 'User',
    'teacher': 'User',
    'parent': 'User',
    'class': 'Class',
    'grade': 'Grade',
    'exam': 'Exam',
    'asset': 'Asset',
    'organization': 'Organization',
    'branch': 'Branch'
  };

  const modelName = modelMap[resourceType];
  return modelName ? mongoose.model(modelName) : null;
}

/**
 * Log security events
 * @param {Object} req - Express request object
 * @param {string} eventType - Type of security event
 * @param {string} message - Event message
 * @param {Object} user - User object
 */
async function logSecurityEvent(req, eventType, message, user) {
  try {
    await SystemLog.logEvent({
      organizationId: user?.organizationId,
      level: eventType === 'access_denied' ? 'warning' : 'info',
      category: 'security',
      message: message,
      userId: user?.id,
      action: eventType,
      resource: 'rbac',
      requestInfo: {
        method: req.method,
        url: req.originalUrl,
        userAgent: req.get('User-Agent'),
        ipAddress: req.ip,
        headers: {
          'user-agent': req.get('User-Agent'),
          'x-forwarded-for': req.get('X-Forwarded-For')
        }
      },
      metadata: {
        source: 'rbac_middleware'
      }
    });
  } catch (error) {
    console.error('Failed to log security event:', error);
  }
}

// Export middleware functions
module.exports = {
  requirePermission,
  requireResourceAccess,
  requireAllPermissions,
  requireAnyPermission,
  requireMinimumLevel,
  requireRole, // Backward compatibility
  checkUserPermission,
  evaluateConditions
};