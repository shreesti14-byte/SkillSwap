import { Router } from 'express';
import {
  claimOpenSession,
  confirmSessionBooking,
  createSession,
  deleteSession,
  getSessionQuiz,
  getSessions,
  submitSessionFeedback,
  submitSessionQuiz,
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
router.post('/:id/claim', claimOpenSession);
router.patch('/:id/confirm-booking', confirmSessionBooking);
router.post('/:id/feedback', validate(sessionFeedbackSchema), submitSessionFeedback);
router.get('/:id/quiz', getSessionQuiz);
router.post('/:id/quiz', submitSessionQuiz);
router.put('/:id', validate(updateSessionSchema), updateSession);
router.delete('/:id', deleteSession);

export default router;
