import { Router } from 'express';
import {
  createCommunity,
  createCommunityPost,
  createCommunitySession,
  getCommunities,
  getCommunityById,
  joinCommunity,
  joinCommunitySession,
  leaveCommunity,
  updateCommunitySessionStatus,
} from '../controllers/communityController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createCommunityPostSchema,
  createCommunitySchema,
  createCommunitySessionSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.get('/', getCommunities);
router.post('/', validate(createCommunitySchema), createCommunity);
router.get('/:id', getCommunityById);
router.post('/:id/join', joinCommunity);
router.post('/:id/leave', leaveCommunity);
router.post('/:id/sessions', validate(createCommunitySessionSchema), createCommunitySession);
router.post('/:id/sessions/:sessionId/join', joinCommunitySession);
router.patch('/:id/sessions/:sessionId/status', updateCommunitySessionStatus);
router.post('/:id/posts', validate(createCommunityPostSchema), createCommunityPost);

export default router;
