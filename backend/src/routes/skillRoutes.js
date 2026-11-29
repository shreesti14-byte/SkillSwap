import { Router } from 'express';
import {
  createSkill,
  deleteSkill,
  getSkillDetail,
  getSkills,
  updateSkill,
} from '../controllers/skillController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { skillSchema, updateSkillSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', getSkills);
router.get('/:idOrSlug', getSkillDetail);
router.post('/', protect, validate(skillSchema), createSkill);
router.put('/:id', protect, validate(updateSkillSchema), updateSkill);
router.delete('/:id', protect, deleteSkill);

export default router;
