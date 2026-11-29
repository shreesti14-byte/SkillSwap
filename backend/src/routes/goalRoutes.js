import { Router } from 'express';
import {
  createGoal,
  deleteGoal,
  getGoals,
  toggleMilestone,
  updateGoal,
} from '../controllers/engagementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createGoalSchema, updateGoalSchema } from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.get('/', getGoals);
router.post('/', validate(createGoalSchema), createGoal);
router.put('/:id', validate(updateGoalSchema), updateGoal);
router.patch('/:id/milestones/:milestoneId', toggleMilestone);
router.delete('/:id', deleteGoal);

export default router;
