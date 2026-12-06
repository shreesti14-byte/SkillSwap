import { Router } from 'express';
import {
  getGoogleConfig,
  getMe,
  googleAuth,
  login,
  logout,
  signup,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { googleAuthSchema, loginSchema, signupSchema } from '../validators/schemas.js';

const router = Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.get('/google/config', getGoogleConfig);
router.post('/google', validate(googleAuthSchema), googleAuth);
router.post('/logout', logout);
router.get('/me', protect, getMe);

export default router;
