import { Router } from 'express';
import {
  cancelMentorship,
  completeMentorship,
  getMentorshipById,
  getMentorships,
} from '../controllers/mentorshipController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getMentorships);
router.get('/:id', getMentorshipById);
router.patch('/:id/complete', completeMentorship);
router.patch('/:id/cancel', cancelMentorship);

export default router;
