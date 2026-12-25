const jwt = require('jsonwebtoken');

const VALID_ROLES = ['student', 'warden'];

function extractBearerToken(req) {
  const header = req.get('authorization');
  if (!header || typeof header !== 'string') {
    return null;
  }

  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2 || !/^Bearer$/i.test(parts[0]) || !parts[1]) {
    return null;
  }

  return parts[1];
}

function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    const err = new Error('JWT_SECRET is not configured');
    err.statusCode = 500;
    return next(err);
  }

  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch (err) {
    const message =
      err && err.name === 'TokenExpiredError'
        ? 'Token expired'
        : 'Invalid token';
    return res.status(401).json({
      success: false,
      message,
    });
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.id !== 'string' ||
    !payload.id.trim() ||
    !VALID_ROLES.includes(payload.role)
  ) {
    return res.status(401).json({
      success: false,
      message: 'Invalid token payload',
    });
  }

  req.user = {
    id: payload.id.trim(),
    role: payload.role,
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
