const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');

// Checks the "Authorization: Bearer <token>" header.
exports.requireAuth = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Log in to continue');
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.studentId = payload.sub;
  } catch {
    throw new ApiError(401, 'Your session is invalid or has expired');
  }
  next();
};

// Students may only touch their own record.
exports.requireSelf = (req, res, next) => {
  if (req.studentId !== req.params.id) {
    throw new ApiError(403, 'You can only access your own account');
  }
  next();
};
