export const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ success: false, message: 'Access denied for this role' });
    }
    if (req.user.role === 'ngo' && req.user.verificationStatus !== 'approved') {
      return res.status(403).json({
        success: false,
        verificationStatus: req.user.verificationStatus,
        message: 'NGO account approval is required for this action',
      });
    }
    next();
  };
};
