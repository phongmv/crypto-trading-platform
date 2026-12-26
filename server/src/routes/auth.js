/**
 * Authentication routes, mounted at /auth.
 */
import { Router } from 'express';
import authService from '../services/authService.js';
import { verifyToken, validateSignup, validateLogin } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/validation.js';

const router = Router();

/** POST /auth/signup { email, password, confirmPassword } -> 201 { user, token } */
router.post('/signup', validateSignup, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.register(email, password);
  res.status(201).json(result);
}));

/** POST /auth/login { email, password } -> { user, token } */
router.post('/login', validateLogin, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  res.json(result);
}));

/** GET /auth/verify (JWT) -> the user the token belongs to */
router.get('/verify', verifyToken, asyncHandler(async (req, res) => {
  const result = await authService.getUserById(req.user.userId);
  res.json(result);
}));

export default router;
