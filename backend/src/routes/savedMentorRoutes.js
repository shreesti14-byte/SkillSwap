import { Router } from 'express';
import {
  getSavedMentors,
  removeSavedMentor,
  saveMentor,
} from '../controllers/engagementController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getSavedMentors);
router.post('/:mentorId', saveMentor);
router.delete('/:mentorId', removeSavedMentor);

export default router;
