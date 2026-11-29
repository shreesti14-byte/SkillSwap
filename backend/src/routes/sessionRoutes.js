import { Router } from 'express';
import {
  confirmSessionBooking,
  createSession,
  deleteSession,
  getSessions,
  submitSessionFeedback,
  updateSession,
} from '../controllers/mentorshipController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createSessionSchema,
  sessionFeedbackSchema,
  updateSessionSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.post('/', validate(createSessionSchema), createSession);
router.get('/', getSessions);
router.patch('/:id/confirm-booking', confirmSessionBooking);
router.post('/:id/feedback', validate(sessionFeedbackSchema), submitSessionFeedback);
router.put('/:id', validate(updateSessionSchema), updateSession);
router.delete('/:id', deleteSession);

export default router;
