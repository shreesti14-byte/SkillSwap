import { Router } from 'express';
import {
  getPracticeCatalog,
  getPracticeItemById,
  submitPracticeItem,
} from '../controllers/practiceController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getPracticeCatalog);
router.get('/:id', getPracticeItemById);
router.post('/:id/submit', submitPracticeItem);

export default router;
