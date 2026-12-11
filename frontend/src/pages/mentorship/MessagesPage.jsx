import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MessageSquare, Plus, Search, Users } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { chatService } from '../../services/skillSwapService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate, MODE_LABELS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { ChatThreadView } from '../../components/chat/ChatThreadView';

export const MessagesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { openChatWithUser } = useChat();

  const initialChatId = searchParams.get('chat') || null;
  const [selectedId, setSelectedId] = useState(initialChatId);
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const debouncedSearch = useDebounce(searchTerm, 250);

  useEffect(() => {
    const paramChat = searchParams.get('chat');
    if (paramChat && paramChat !== selectedId) {
      setSelectedId(paramChat);
    }
  }, [searchParams, selectedId]);

  const { data: convData, isLoading: convLoading } = useQuery({
    queryKey: ['chat-conversations'],
    queryFn: chatService.getConversations,
    refetchInterval: 8000,
  });

  const { data: contactsData, isLoading: contactsLoading } = useQuery({
    queryKey: ['chat-contacts', debouncedSearch],
    queryFn: () => chatService.getContacts(debouncedSearch),
    enabled: showNewChat,
  });

  const conversations = convData?.conversations || [];
  const suggestedContacts = convData?.suggestedContacts || [];
  const contacts = contactsData?.contacts || [];

  useEffect(() => {
    if (!selectedId && conversations.length > 0) {
      setSelectedId(conversations[0]._id);
    }
  }, [selectedId, conversations]);

  const selectConversation = (convId) => {
    setSelectedId(convId);
    setShowNewChat(false);
    if (convId) {
      setSearchParams({ chat: convId }, { replace: true });
    }
  };

  const handleStartChat = async (partnerId) => {
    const conv = await openChatWithUser(partnerId, { openWidget: false });
    if (conv?._id) {
      selectConversation(conv._id);
    }
  };

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      const mode = conv.partner?.mode || '';
      if (roleFilter === 'mentor' && !['mentor', 'both'].includes(mode)) return false;
      if (roleFilter === 'learner' && !['learner', 'both'].includes(mode)) return false;

      if (!searchTerm.trim() || showNewChat) return true;
      const q = searchTerm.trim().toLowerCase();
      return (
        conv.partner?.fullName?.toLowerCase().includes(q) ||
        conv.lastMessage?.toLowerCase().includes(q) ||
        conv.mentorshipContext?.skillName?.toLowerCase().includes(q)
      );
    });
  }, [conversations, roleFilter, searchTerm, showNewChat]);

  return (
    <div className="space-y-5">
      <PageHeroBanner
        compact
        livePulse
        image="/images/mentors-community.jpg"
        imageAlt="Mentor and learner direct communication"
        eyebrow="Direct Communication"
        title="Mentor & Learner Chatbox"
        subtitle="Chat 1:1 with mentors and learners to ask doubts, align on learning goals, and coordinate sessions."
        rightContent={
          <Button
            variant="hero"
            size="sm"
            onClick={() => setShowNewChat((prev) => !prev)}
          >
            {showNewChat ? (
              <>
                <MessageSquare className="h-4 w-4" />
                View Inbox
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Start New Chat
              </>
            )}
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="grid h-[calc(100vh-16rem)] min-h-[480px] max-h-[680px] lg:grid-cols-12">
          {/* Left Sidebar: Conversations / Contacts */}
          <div
            className={`flex min-h-0 flex-col border-r border-[#E5E7EB] bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-4 ${
              selectedId ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="space-y-2.5 border-b border-[#E5E7EB] p-3.5 dark:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    showNewChat
                      ? 'Search mentors or learners...'
                      : 'Search conversations...'
                  }
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] py-2 pl-9 pr-3 text-sm text-[#172033] focus:border-[#4338CA] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {!showNewChat && (
                <div className="flex gap-1.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'mentor', label: 'Mentors' },
                    { id: 'learner', label: 'Learners' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRoleFilter(tab.id)}
                      className={`flex-1 cursor-pointer rounded-lg py-1 text-xs font-semibold transition-colors ${
                        roleFilter === tab.id
                          ? 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-300'
                          : 'text-[#64748B] hover:bg-[#F8F9FC] dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2.5">
              {showNewChat ? (
                contactsLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                      />
                    ))}
                  </div>
                ) : contacts.length === 0 ? (
                  <div className="py-12 text-center text-sm text-[#64748B]">
                    No mentors or learners matched &ldquo;{searchTerm}&rdquo;.
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Select Member to Message
                    </p>
                    {contacts.map((person) => (
                      <button
                        key={person._id}
                        type="button"
                        onClick={() => handleStartChat(person._id)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl p-2.5 text-left transition-colors hover:bg-[#F8F9FC] dark:hover:bg-slate-800/70"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar src={person.profileImage} name={person.fullName} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                              {person.fullName}
                            </p>
                            <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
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
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                    />
                  ))}
                </div>
              ) : filteredConversations.length === 0 && suggestedContacts.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <Users className="h-9 w-9 text-[#4338CA]/60" />
                  <p className="mt-2 text-sm font-semibold text-[#172033] dark:text-white">
                    No conversations yet
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                    Start a conversation with any mentor or learner to collaborate directly.
                  </p>
                  <Button
                    size="sm"
                    className="mt-4"
                    onClick={() => setShowNewChat(true)}
                  >
                    <Plus className="h-4 w-4" />
                    Start New Chat
                  </Button>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredConversations.map((conv) => {
                    const isActive = conv._id === selectedId;
                    return (
                      <button
                        key={conv._id}
                        type="button"
                        onClick={() => selectConversation(conv._id)}
                        className={`flex w-full cursor-pointer items-start justify-between gap-2.5 rounded-xl p-3 text-left transition-colors ${
                          isActive
                            ? 'bg-[#EEF2FF] dark:bg-indigo-950/60'
                            : 'hover:bg-[#F8F9FC] dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            src={conv.partner?.profileImage}
                            name={conv.partner?.fullName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                                {conv.partner?.fullName}
                              </p>
                              <Badge variant="neutral" className="px-1.5 py-0 text-[10px]">
                                {MODE_LABELS[conv.partner?.mode] || 'Member'}
                              </Badge>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-[#64748B] dark:text-slate-400">
                              {conv.lastMessage || 'No messages yet — say hi!'}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-[10px] text-[#64748B] tabular-nums">
                            {formatDate(conv.lastMessageAt, { year: undefined })}
                          </span>
                          {conv.unreadCount > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#4338CA] px-1.5 text-[10px] font-bold text-white tabular-nums">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}

                  {suggestedContacts.length > 0 && (
                    <div className="mt-4 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
                      <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Active Mentorship Partners
                      </p>
                      {suggestedContacts.map((item) => (
                        <button
                          key={item.partner?._id}
                          type="button"
                          onClick={() => handleStartChat(item.partner?._id)}
                          className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl p-2.5 text-left transition-colors hover:bg-[#F8F9FC] dark:hover:bg-slate-800/70"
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
                          <Badge variant="indigo">Chat</Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Active Chat Thread */}
          <div
            className={`min-h-0 flex-col lg:col-span-8 ${
              selectedId ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <ChatThreadView
              conversationId={selectedId}
              onBack={() => setSelectedId(null)}
            />
          </div>
        </div>
      </Card>
    </div>
  );
};
