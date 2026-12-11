import { Router } from 'express';
import {
  acceptRequest,
  cancelRequest,
  createRequest,
  getReceivedRequests,
  getSentRequests,
  rejectRequest,
} from '../controllers/requestController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createRequestSchema, respondRequestSchema } from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.post('/', validate(createRequestSchema), createRequest);
router.get('/sent', getSentRequests);
router.get('/received', getReceivedRequests);
router.patch('/:id/accept', validate(respondRequestSchema), acceptRequest);
router.patch('/:id/reject', validate(respondRequestSchema), rejectRequest);
router.patch('/:id/cancel', cancelRequest);

export default router;
