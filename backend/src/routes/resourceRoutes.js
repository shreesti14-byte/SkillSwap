import { Router } from 'express';
import {
  createResource,
  deleteResource,
  getResources,
} from '../controllers/engagementController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { uploadResourceFile } from '../middleware/uploadMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getResources);
router.post('/', protect, uploadResourceFile.single('file'), createResource);
router.delete('/:id', protect, deleteResource);

export default router;
