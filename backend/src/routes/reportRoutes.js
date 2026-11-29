import { Router } from 'express';
import { createReport } from '../controllers/engagementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createReportSchema } from '../validators/schemas.js';

const router = Router();

router.post('/', protect, validate(createReportSchema), createReport);

export default router;
