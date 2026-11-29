import { Router } from 'express';
import {
  bookWorkshop,
  getAllAchievements,
  getMyAchievements,
  getRewardsOverview,
  unlockPremiumResource,
} from '../controllers/rewardsController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getRewardsOverview);
router.get('/achievements', getAllAchievements);
router.get('/my-achievements', protect, getMyAchievements);
router.post('/workshops/:id/book', protect, bookWorkshop);
router.post('/resources/:id/unlock', protect, unlockPremiumResource);

export default router;
