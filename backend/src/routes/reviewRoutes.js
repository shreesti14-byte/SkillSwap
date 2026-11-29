import { Router } from 'express';
import {
  createReview,
  getMyReviews,
  getReviewsForUser,
} from '../controllers/engagementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createReviewSchema } from '../validators/schemas.js';

const router = Router();

router.post('/', protect, validate(createReviewSchema), createReview);
router.get('/my', protect, getMyReviews);
router.get('/:userId', getReviewsForUser);

export default router;
