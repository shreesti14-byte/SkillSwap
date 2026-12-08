import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  directResetPassword,
  forgotPassword,
  getForgotPasswordConfig,
  getGoogleConfig,
  getMe,
  googleAuth,
  login,
  logout,
  resetPassword,
  resetPasswordWithGoogle,
  signup,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  directResetPasswordSchema,
  forgotPasswordSchema,
  googleAuthSchema,
  googleResetPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from '../validators/schemas.js';

const router = Router();

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many password reset requests. Please try again later.' },
});

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.get('/google/config', getGoogleConfig);
router.post('/google', validate(googleAuthSchema), googleAuth);
router.get('/forgot-password/config', getForgotPasswordConfig);
router.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', passwordResetLimiter, validate(resetPasswordSchema), resetPassword);
router.post(
  '/reset-password/direct',
  passwordResetLimiter,
  validate(directResetPasswordSchema),
  directResetPassword
);
router.post(
  '/reset-password/google',
  passwordResetLimiter,
  validate(googleResetPasswordSchema),
  resetPasswordWithGoogle
);
router.post('/logout', logout);
router.get('/me', protect, getMe);

export default router;
