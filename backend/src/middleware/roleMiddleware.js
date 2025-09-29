const jwt = require('jsonwebtoken');
const User = require('../models/User');

const roleMiddleware = (allowedRoles) => {
  return async (req, res, next) => {
    try {
      const token = req.header('Authorization')?.replace('Bearer ', '');

      if (!token) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      const user = await User.findById(decoded.userId).populate('roleId');

      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid token.' });
      }

      // Check if user role is in allowed roles
      const userRole = user.roleId?.name || user.role;
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Insufficient permissions.'
        });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error('Role middleware error:', error);
      res.status(401).json({ success: false, message: 'Invalid token.' });
    }
  };
};

module.exports = roleMiddleware;