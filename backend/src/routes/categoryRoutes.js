import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../controllers/skillController.js';
import { optionalAuth, protect, requireAdmin } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { categorySchema } from '../validators/schemas.js';

const router = Router();

router.get('/', optionalAuth, getCategories);
router.post('/', protect, requireAdmin, validate(categorySchema), createCategory);
router.put('/:id', protect, requireAdmin, validate(categorySchema.partial()), updateCategory);
router.delete('/:id', protect, requireAdmin, deleteCategory);

export default router;
