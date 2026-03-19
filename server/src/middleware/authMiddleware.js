import authService from '../services/authService.js';

/**
 * Middleware to verify JWT token
 */
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'No token provided',
      });
    }

    const decoded = await authService.verifyToken(token);

    // Normalize payload shape for backward/forward compatibility.
    // Some tokens use { userId }, others might use { id }.
    const normalizedUserId = decoded?.id ?? decoded?.userId;
    if (!normalizedUserId) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token payload (missing user id)',
      });
    }

    req.user = {
      ...decoded,
      id: normalizedUserId,
      userId: normalizedUserId,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: error.message || 'Invalid token',
    });
  }
};

/**
 * Validation middleware for signup
 */
export const validateSignup = (req, res, next) => {
  const { email, password, confirmPassword } = req.body;

  if (!email || !password || !confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'Email, password, and password confirmation are required',
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'Passwords do not match',
    });
  }

  next();
};

/**
 * Validation middleware for login
 */
export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Email and password are required',
    });
  }

  next();
};
