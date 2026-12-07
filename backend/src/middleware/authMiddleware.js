const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'opspilot_hackathon_super_secret_key_2026'
      );

      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) {
        return res.status(401).json({ message: 'User not found in system' });
      }

      next();
    } catch (error) {
      console.error('Auth verification error:', error.message);
      return res.status(401).json({ message: 'Not authorized, token verification failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

const isAdminRole = (role) => ['Administrator', 'Operations Manager'].includes(role);
const isOfficerRole = (role) => ['Officer', 'Field Officer'].includes(role);
const isCitizenRole = (role) => role === 'Citizen';

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const userRole = req.user.role;
    const hasAccess = allowedRoles.some((allowed) => {
      if (allowed === 'Administrator') return isAdminRole(userRole);
      if (allowed === 'Officer') return isOfficerRole(userRole);
      return userRole === allowed;
    });

    if (!hasAccess) {
      return res.status(403).json({ message: 'Forbidden: insufficient permissions for this action' });
    }

    next();
  };
};

module.exports = {
  protect,
  authorize,
  isAdminRole,
  isOfficerRole,
  isCitizenRole,
};
