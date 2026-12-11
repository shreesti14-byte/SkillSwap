import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Maximize2, MessageSquare, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { chatService } from '../../services/skillSwapService';
import { useDebounce } from '../../hooks/useDebounce';
import { MODE_LABELS } from '../../utils/constants';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { ChatThreadView } from './ChatThreadView';

export const ChatboxWidget = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const {
    isOpen,
    activeConversationId,
    setActiveConversationId,
    unreadCount,
    toggleChatbox,
    closeChatbox,
    openChatWithUser,
  } = useChat();
  const location = useLocation();

  const [showNewChat, setShowNewChat] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 250);

  const isOnMessagesPage = location.pathname.startsWith('/messages');
  const shouldRender = isAuthenticated && !isAdmin && !isOnMessagesPage;

  const { data: convData, isLoading: convLoading } = useQuery({
    queryKey: ['chat-conversations'],
    queryFn: chatService.getConversations,
    enabled: shouldRender && isOpen,
    refetchInterval: isOpen ? 8000 : false,
  });

  const { data: contactsData, isLoading: contactsLoading } = useQuery({
    queryKey: ['chat-contacts', debouncedSearch],
    queryFn: () => chatService.getContacts(debouncedSearch),
    enabled: shouldRender && isOpen && showNewChat,
  });

  const conversations = convData?.conversations || [];
  const suggestedContacts = convData?.suggestedContacts || [];
  const searchedContacts = contactsData?.contacts || [];

  const filteredConversations = useMemo(() => {
    if (!searchTerm.trim() || showNewChat) return conversations;
    const q = searchTerm.trim().toLowerCase();
    return conversations.filter(
      (c) =>
        c.partner?.fullName?.toLowerCase().includes(q) ||
        c.lastMessage?.toLowerCase().includes(q)
    );
  }, [conversations, searchTerm, showNewChat]);

  if (!shouldRender) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      {isOpen ? (
        <div
          className="animate-modal-pop flex h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:w-[390px]"
          role="dialog"
          aria-label="Mentor and Learner Chatbox"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#1C3593] to-[#4338CA] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4.5 w-4.5" />
              <div>
                <p className="font-display text-sm font-bold leading-tight">
                  Mentor–Learner Chatbox
                </p>
                <p className="text-[10px] text-indigo-100">
                  Direct 1:1 communication
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveConversationId(null);
                  setShowNewChat((prev) => !prev);
                }}
                title="Start new chat"
                className="rounded-lg p-1.5 text-white/85 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
                aria-label="Start new chat"
              >
                <Plus className="h-4 w-4" />
              </button>
              <Link
                to={activeConversationId ? `/messages?chat=${activeConversationId}` : '/messages'}
                onClick={closeChatbox}
                title="Open full Messages page"
                className="rounded-lg p-1.5 text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                aria-label="Open full Messages page"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={closeChatbox}
                title="Close chatbox"
                className="rounded-lg p-1.5 text-white/85 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
                aria-label="Close chatbox"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body: Active Thread OR Conversation / Contact List */}
          {activeConversationId ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <ChatThreadView
                conversationId={activeConversationId}
                compact
                onBack={() => setActiveConversationId(null)}
                onNavigateAway={closeChatbox}
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Search + Mode Switch */}
              <div className="border-b border-[#E5E7EB] p-3 dark:border-slate-800">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={
                      showNewChat
                        ? 'Search mentors or learners by name...'
                        : 'Search conversations...'
                    }
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] py-2 pl-8 pr-3 text-xs text-[#172033] focus:border-[#4338CA] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowNewChat(false)}
                    className={`flex-1 cursor-pointer rounded-lg py-1 text-xs font-semibold transition-colors ${
                      !showNewChat
                        ? 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-300'
                        : 'text-[#64748B] hover:bg-[#F8F9FC] dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    Inbox ({conversations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewChat(true)}
                    className={`flex-1 cursor-pointer rounded-lg py-1 text-xs font-semibold transition-colors ${
                      showNewChat
                        ? 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-300'
                        : 'text-[#64748B] hover:bg-[#F8F9FC] dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    New Chat
                  </button>
                </div>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto p-2">
                {showNewChat ? (
                  contactsLoading ? (
                    <div className="space-y-2 p-2">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                        />
                      ))}
                    </div>
                  ) : searchedContacts.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#64748B] dark:text-slate-400">
                      No mentors or learners matched your search.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {searchedContacts.map((person) => (
                        <button
                          key={person._id}
                          type="button"
                          onClick={async () => {
                            await openChatWithUser(person._id);
                            setShowNewChat(false);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl p-2.5 text-left transition-colors hover:bg-[#F8F9FC] dark:hover:bg-slate-800/70"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar src={person.profileImage} name={person.fullName} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#172033] dark:text-white">
                                {person.fullName}
                              </p>
                              <p className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                                {person.headline || person.professionOrEducation || MODE_LABELS[person.mode]}
                              </p>
                            </div>
                          </div>
                          <Badge variant="indigo" className="shrink-0 text-[10px]">
                            {MODE_LABELS[person.mode] || 'Member'}
                          </Badge>
                        </button>
                      ))}
                    </div>
                  )
                ) : convLoading ? (
                  <div className="space-y-2 p-2">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                      />
                    ))}
                  </div>
                ) : filteredConversations.length === 0 && suggestedContacts.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                    <MessageSquare className="h-8 w-8 text-[#4338CA]/60" />
                    <p className="mt-2 text-xs font-semibold text-[#172033] dark:text-white">
                      No chats yet
                    </p>
                    <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
                      Click &ldquo;New Chat&rdquo; above to message any mentor or learner.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowNewChat(true)}
                      className="mt-3 cursor-pointer rounded-xl bg-[#4338CA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3730A3]"
                    >
                      Find Someone to Chat
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {filteredConversations.map((conv) => (
                      <button
                        key={conv._id}
                        type="button"
                        onClick={() => setActiveConversationId(conv._id)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl p-2.5 text-left transition-colors hover:bg-[#F8F9FC] dark:hover:bg-slate-800/70"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar
                            src={conv.partner?.profileImage}
                            name={conv.partner?.fullName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-xs font-semibold text-[#172033] dark:text-white">
                                {conv.partner?.fullName}
                              </p>
                              <Badge variant="neutral" className="px-1.5 py-0 text-[9px]">
                                {MODE_LABELS[conv.partner?.mode] || 'Member'}
                              </Badge>
                            </div>
                            <p className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                              {conv.lastMessage || 'No messages yet — say hi!'}
                            </p>
                          </div>
                        </div>
                        {conv.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#4338CA] px-1.5 text-[10px] font-bold text-white tabular-nums">
                            {conv.unreadCount}
                          </span>
                        )}
                      </button>
                    ))}

                    {suggestedContacts.length > 0 && (
                      <div className="mt-3 border-t border-[#E5E7EB] pt-2 dark:border-slate-800">
                        <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Your Mentorship Partners
                        </p>
                        {suggestedContacts.map((item) => (
                          <button
                            key={item.partner?._id}
                            type="button"
                            onClick={() => openChatWithUser(item.partner?._id)}
                            className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-[#F8F9FC] dark:hover:bg-slate-800/70"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Avatar
                                src={item.partner?.profileImage}
                                name={item.partner?.fullName}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#172033] dark:text-white">
                                  {item.partner?.fullName}
                                </p>
                                <p className="truncate text-[11px] text-[#64748B]">
                                  {item.relationLabel} • {item.skillName}
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-[#4338CA] dark:text-indigo-400">
                              Chat
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={toggleChatbox}
          aria-label="Open Mentor-Learner Chatbox"
          className="group flex cursor-pointer items-center gap-2.5 rounded-full bg-gradient-to-r from-[#1C3593] to-[#4338CA] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-900/25 transition-all hover:scale-[1.03] hover:shadow-xl"
        >
          <MessageSquare className="h-5 w-5" />
          <span className="hidden sm:inline">Chatbox</span>
          {unreadCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1.5 text-[11px] font-bold text-slate-950 tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
};
