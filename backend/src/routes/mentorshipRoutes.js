import { Router } from 'express';
import {
  bookMentorshipSlot,
  cancelMentorship,
  completeMentorship,
  getMentorshipById,
  getMentorshipMessages,
  getMentorships,
  postMentorshipMessage,
} from '../controllers/mentorshipController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { bookMentorshipSlotSchema, mentorshipMessageSchema } from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.get('/', getMentorships);
router.get('/:id', getMentorshipById);
router.get('/:id/messages', getMentorshipMessages);
router.post('/:id/messages', validate(mentorshipMessageSchema), postMentorshipMessage);
router.post('/:id/book-session', validate(bookMentorshipSlotSchema), bookMentorshipSlot);
router.patch('/:id/complete', completeMentorship);
router.patch('/:id/cancel', cancelMentorship);

export default router;
