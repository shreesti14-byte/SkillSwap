import { Router } from 'express';
import {
  deleteUser,
  getPlatformStats,
  getRecommendedMentors,
  getUserById,
  getUsers,
  updateProfile,
} from '../controllers/userController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { updateProfileSchema } from '../validators/schemas.js';

const router = Router();

router.get('/stats/platform', getPlatformStats);
router.get('/recommended', protect, getRecommendedMentors);
router.put('/profile', protect, validate(updateProfileSchema), updateProfile);
router.get('/', optionalAuth, getUsers);
router.get('/:id', optionalAuth, getUserById);
router.delete('/:id', protect, deleteUser);

export default router;
