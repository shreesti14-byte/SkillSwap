import { Router } from 'express';
import {
  getChatContacts,
  getConversationMessages,
  getConversations,
  getOrCreateConversation,
  getUnreadChatCount,
  markConversationRead,
  sendConversationMessage,
} from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { directMessageSchema, startConversationSchema } from '../validators/schemas.js';

const router = Router();

router.use(protect);

router.get('/unread-count', getUnreadChatCount);
router.get('/contacts', getChatContacts);
router.get('/conversations', getConversations);
router.post('/conversations', validate(startConversationSchema), getOrCreateConversation);
router.get('/conversations/:conversationId/messages', getConversationMessages);
router.post(
  '/conversations/:conversationId/messages',
  validate(directMessageSchema),
  sendConversationMessage
);
router.patch('/conversations/:conversationId/read', markConversationRead);

export default router;
