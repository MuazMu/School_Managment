const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.substring(7);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid token format.'
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.userId)
        .select('-credentials.password -credentials.passwordResetToken')
        .lean();

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Token is valid but user not found.'
        });
      }

      if (!user.isActive || user.status === 'suspended') {
        return res.status(401).json({
          success: false,
          message: 'Account is inactive or suspended.'
        });
      }

      if (user.isLocked) {
        return res.status(401).json({
          success: false,
          message: 'Account is temporarily locked due to multiple failed login attempts.'
        });
      }

      req.user = user;
      req.token = token;
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token has expired.',
          code: 'TOKEN_EXPIRED'
        });
      } else if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token.',
          code: 'INVALID_TOKEN'
        });
      } else {
        throw jwtError;
      }
    }
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during authentication.'
    });
  }
};

const roleMiddleware = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions for this action.'
      });
    }

    next();
  };
};

const permissionMiddleware = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (req.user.role === 'super_admin') {
      return next();
    }

    if (!req.user.permissions.includes(requiredPermission) && !req.user.permissions.includes('*')) {
      return res.status(403).json({
        success: false,
        message: `Permission '${requiredPermission}' required for this action.`
      });
    }

    next();
  };
};

const branchAccessMiddleware = (req, res, next) => {
  const { branchId } = req.params;

  if (!branchId) {
    return next();
  }

  if (req.user.role === 'super_admin' || req.user.role === 'admin') {
    return next();
  }

  if (!req.user.branchIds.includes(branchId)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied to this branch.'
    });
  }

  next();
};

// Authorize specific roles (alias for backwards compatibility)
const authorizeRoles = (...allowedRoles) => {
  return roleMiddleware(allowedRoles);
};

module.exports = {
  authMiddleware,
  authenticateToken: authMiddleware,  // Export as both names for compatibility
  roleMiddleware,
  authorizeRoles,
  permissionMiddleware,
  branchAccessMiddleware
};