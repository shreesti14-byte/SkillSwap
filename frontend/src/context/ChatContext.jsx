import { createContext, useCallback, useContext, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { chatService } from '../services/skillSwapService';
import { getErrorMessage } from '../services/api';

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const { isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [openingChat, setOpeningChat] = useState(false);

  const enabled = isAuthenticated && !isAdmin;

  const { data: unreadData } = useQuery({
    queryKey: ['chat-unread-count'],
    queryFn: chatService.getUnreadCount,
    enabled,
    refetchInterval: 10000,
    staleTime: 5000,
  });

  const openChatbox = useCallback((conversationId = null) => {
    if (conversationId) {
      setActiveConversationId(conversationId);
    }
    setIsOpen(true);
  }, []);

  const closeChatbox = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleChatbox = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const openChatWithUser = useCallback(
    async (partnerId, { openWidget = true } = {}) => {
      if (!isAuthenticated) {
        toast.info('Please log in to chat with mentors and learners.');
        return null;
      }
      if (!partnerId) return null;

      try {
        setOpeningChat(true);
        const res = await chatService.startConversation(partnerId);
        const convId = res?.conversation?._id;
        if (convId) {
          setActiveConversationId(convId);
          if (openWidget) setIsOpen(true);
          queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
          queryClient.invalidateQueries({ queryKey: ['chat-unread-count'] });
        }
        return res?.conversation || null;
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not start chat.'));
        return null;
      } finally {
        setOpeningChat(false);
      }
    },
    [isAuthenticated, queryClient, toast]
  );

  const value = {
    isOpen,
    activeConversationId,
    setActiveConversationId,
    openingChat,
    unreadCount: unreadData?.unreadCount || 0,
    openChatbox,
    closeChatbox,
    toggleChatbox,
    openChatWithUser,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
};
