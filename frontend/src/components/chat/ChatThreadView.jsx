import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { chatService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { MODE_LABELS } from '../../utils/constants';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

const QUICK_STARTERS = [
  'Hi! I would love to connect and discuss learning goals.',
  'Are you available for a 1:1 mentorship session this week?',
  'Quick question about a skill topic — can we chat?',
];

const formatMessageTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

const formatDayLabel = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const ChatThreadView = ({
  conversationId,
  compact = false,
  onBack,
  onNavigateAway,
}) => {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [text, setText] = useState('');
  const [messageType, setMessageType] = useState('text');
  const bottomRef = useRef(null);
  const lastCountRef = useRef(0);

  const { data, isLoading } = useQuery({
    queryKey: ['chat-messages', conversationId],
    queryFn: () => chatService.getMessages(conversationId),
    enabled: Boolean(conversationId),
    refetchInterval: 4000,
  });

  const conversation = data?.conversation || null;
  const partner = conversation?.partner || null;
  const messages = data?.messages || [];
  const mentorshipContext = conversation?.mentorshipContext || null;

  useEffect(() => {
    if (conversationId && data) {
      queryClient.invalidateQueries({ queryKey: ['chat-unread-count'] });
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
    }
  }, [conversationId, data, queryClient]);

  useEffect(() => {
    if (messages.length !== lastCountRef.current) {
      lastCountRef.current = messages.length;
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, conversationId]);

  const sendMutation = useMutation({
    mutationFn: (payload) => chatService.sendMessage(conversationId, payload),
    onSuccess: () => {
      setText('');
      setMessageType('text');
      queryClient.invalidateQueries({ queryKey: ['chat-messages', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['chat-unread-count'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sendMutation.isPending) return;
    sendMutation.mutate({ text: trimmed, messageType });
  };

  if (!conversationId) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-300">
          <MessageSquare className="h-6 w-6" />
        </div>
        <h3 className="mt-3 font-display text-base font-bold text-[#172033] dark:text-white">
          Mentor &amp; Learner Chatbox
        </h3>
        <p className="mt-1 max-w-xs text-xs text-[#64748B] dark:text-slate-400">
          Select a conversation or start a new chat with any mentor or learner to ask doubts, plan
          sessions, and collaborate.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Partner Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to conversations"
              className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <Avatar src={partner?.profileImage} name={partner?.fullName} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Link
                to={partner?._id ? `/profile/${partner._id}` : '#'}
                onClick={onNavigateAway}
                className="truncate text-sm font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white dark:hover:text-indigo-300"
              >
                {partner?.fullName || 'Loading...'}
              </Link>
              {partner?.mode && (
                <Badge variant="indigo" className="hidden px-1.5 py-0 text-[10px] sm:inline-flex">
                  {MODE_LABELS[partner.mode] || partner.mode}
                </Badge>
              )}
            </div>
            <p className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
              {mentorshipContext
                ? `Active ${mentorshipContext.skillName} Mentorship`
                : partner?.headline || partner?.professionOrEducation || 'SkillSwap Member'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {mentorshipContext?.mentorshipId && (
            <Link
              to={`/mentorships/${mentorshipContext.mentorshipId}`}
              onClick={onNavigateAway}
              className="inline-flex items-center gap-1 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4338CA] hover:bg-[#E0E7FF] dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Workspace
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8F9FC] p-4 dark:bg-slate-950/60">
        {isLoading ? (
          <div className="space-y-3 py-4">
            <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-indigo-100 dark:bg-indigo-950" />
            <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-6 text-center">
            <Sparkles className="h-7 w-7 text-[#4338CA]" />
            <p className="mt-2 text-sm font-semibold text-[#172033] dark:text-white">
              Start chatting with {partner?.fullName?.split(' ')[0] || 'your partner'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-[#64748B] dark:text-slate-400">
              Send a quick greeting or ask a question below.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {QUICK_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => sendMutation.mutate({ text: starter, messageType: 'text' })}
                  className="cursor-pointer rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-left text-xs text-[#172033] transition-colors hover:border-[#4338CA] hover:bg-[#EEF2FF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMine = String(msg.sender?._id || msg.sender) === String(user?._id);
            const prevMsg = idx > 0 ? messages[idx - 1] : null;
            const showDayDivider =
              !prevMsg || formatDayLabel(prevMsg.createdAt) !== formatDayLabel(msg.createdAt);

            return (
              <div key={msg._id} className="space-y-2">
                {showDayDivider && (
                  <div className="flex justify-center py-1">
                    <span className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#64748B] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                      {formatDayLabel(msg.createdAt)}
                    </span>
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                  {!isMine && (
                    <Avatar
                      src={msg.sender?.profileImage}
                      name={msg.sender?.fullName}
                      size="xs"
                    />
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 shadow-2xs ${
                      isMine
                        ? 'rounded-br-sm bg-[#4338CA] text-white'
                        : 'rounded-bl-sm border border-[#E5E7EB] bg-white text-[#172033] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {msg.messageType && msg.messageType !== 'text' && (
                      <div className="mb-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            isMine
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          <HelpCircle className="h-2.5 w-2.5" />
                          {msg.messageType === 'doubt' ? 'Doubt / Question' : 'Session Note'}
                        </span>
                      </div>
                    )}
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                      {msg.text}
                    </p>
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
                        isMine ? 'text-indigo-100/85' : 'text-[#64748B] dark:text-slate-400'
                      }`}
                    >
                      <span>{formatMessageTime(msg.createdAt)}</span>
                      {isMine &&
                        (msg.isRead ? (
                          <CheckCheck className="h-3 w-3 text-emerald-300" aria-label="Read" />
                        ) : (
                          <Check className="h-3 w-3 opacity-80" aria-label="Sent" />
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#E5E7EB] bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
      >
        {!compact && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {[
              { id: 'text', label: 'Message' },
              { id: 'doubt', label: 'Ask Doubt' },
              { id: 'session_note', label: 'Session Note' },
            ].map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setMessageType(tag.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  messageType === tag.id
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E5E7EB] text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Message ${partner?.fullName?.split(' ')[0] || 'partner'}...`}
            maxLength={2000}
            className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3.5 py-2 text-sm text-[#172033] placeholder:text-[#64748B] focus:border-[#4338CA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900"
          />
          <Button
            type="submit"
            size="sm"
            loading={sendMutation.isPending}
            disabled={!text.trim()}
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
            {!compact && <span>Send</span>}
          </Button>
        </div>
      </form>
    </div>
  );
};
