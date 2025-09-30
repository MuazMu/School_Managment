const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Role = require('../models/Role');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'No token provided'
      });
    }

    const token = authHeader.substring(7);

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

      const user = await User.findById(decoded.userId || decoded.id)
        .populate('role')
        .select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'User not found'
        });
      }

      // Add user info to request
      req.user = {
        id: user._id.toString(),
        userId: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role?.name || user.role,
        organizationId: user.organizationId,
        branchId: user.branchId,
        permissions: user.role?.permissions || []
      };

      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expired'
        });
      }
      return res.status(401).json({
        success: false,
        error: 'Invalid token'
      });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication error'
    });
  }
};

const authorize = (resource, action) => {
  return async (req, res, next) => {
    try {
      // Super admin has all permissions
      if (req.user.role === 'super_admin' || req.user.role === 'superadmin') {
        return next();
      }

      // Admin has most permissions
      if (req.user.role === 'admin') {
        // Admins can't access super admin only features
        if (resource === 'system' && action === 'delete') {
          return res.status(403).json({
            success: false,
            error: 'Insufficient permissions'
          });
        }
        return next();
      }

      // Check specific permissions for other roles
      const hasPermission = req.user.permissions?.some(p =>
        p.resource === resource && p.actions?.includes(action)
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: `Missing permission: ${resource}:${action}`
        });
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      res.status(500).json({
        success: false,
        error: 'Authorization error'
      });
    }
  };
};

module.exports = {
  authenticate,
  authorize
};