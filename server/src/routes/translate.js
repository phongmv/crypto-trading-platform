/**
 * Translation route, mounted at /api.
 */
import { Router } from 'express';
import translateService from '../services/translateService.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/validation.js';

const router = Router();

// POST /api/translate. Body: { texts: string[], target?: 'vi' } -> { texts: string[] } in the same order.
router.post('/translate', verifyToken, asyncHandler(async (req, res) => {
  const { texts, target = 'vi' } = req.body || {};
  const translated = await translateService.translate(texts, String(target));
  res.json({ success: true, data: { texts: translated } });
}));

export default router;
