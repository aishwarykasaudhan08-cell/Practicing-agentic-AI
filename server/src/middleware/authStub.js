const VALID_ROLES = ['student', 'warden'];

function requireAuth(req, res, next) {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(401).json({
      success: false,
      message: 'Authentication stub is disabled outside development',
    });
  }

  const userId = req.get('x-user-id') || req.get('x-dev-user-id');
  const userRole = req.get('x-user-role') || req.get('x-dev-role');

  if (!userId || !userId.trim()) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (!userRole || !VALID_ROLES.includes(userRole.trim())) {
    return res.status(401).json({
      success: false,
      message: 'Valid role (student or warden) is required',
    });
  }

  req.user = {
    id: userId.trim(),
    role: userRole.trim(),
  };

  return next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (req.user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: requires ${role} role`,
      });
    }

    return next();
  };
}

module.exports = { requireAuth, requireRole };
