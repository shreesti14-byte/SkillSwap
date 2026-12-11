import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Coins,
  ExternalLink,
  FileText,
  FolderOpen,
  MessageSquare,
  Plus,
  Send,
  Star,
  Target,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useToast } from '../../context/ToastContext';
import {
  engagementService,
  mentorshipService,
  rewardsService,
  sessionService,
} from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, formatDateTime, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { CardSkeleton, ErrorState, StarRating } from '../../components/common/States';
import { LearningProgressIllustration } from '../../components/brand/Illustrations';
import { MentorAvailabilityBooking } from '../../components/profile/MentorAvailabilityBooking';

const sessionSchema = z.object({
  title: z.string().min(3, 'Session title is required').max(140),
  agenda: z.string().max(1000).optional(),
  scheduledDate: z.string().min(1, 'Date and time required'),
  durationMinutes: z.coerce.number().min(15).max(240),
  meetingLink: z.string().max(500).optional(),
  meetingDetails: z.string().max(500).optional(),
});

const goalSchema = z.object({
  title: z.string().min(3, 'Goal title is required').max(150),
  description: z.string().max(600).optional(),
  milestonesText: z.string().min(2, 'Add at least one milestone (one per line)'),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(10, 'Write at least 10 characters').max(1000),
});

const catchupResourceSchema = z.object({
  title: z.string().min(3, 'Title is required (min 3 characters)').max(150),
  resourceType: z.enum(['recording', 'video', 'notes', 'document', 'link', 'article']),
  sessionId: z.string().optional().default(''),
  isMissedSessionCatchup: z.boolean().optional().default(true),
  url: z.string().max(500).optional().default(''),
  notesContent: z.string().max(5000).optional().default(''),
  description: z.string().max(800).optional().default(''),
});

export const MentorshipDetailPage = () => {
  const { id } = useParams();
  const { user, wallet, refreshAuth } = useAuth();
  const { openChatWithUser } = useChat();
  const toast = useToast();
  const queryClient = useQueryClient();
  const threadBottomRef = useRef(null);

  const [sessionModal, setSessionModal] = useState(false);
  const [menteeBookModal, setMenteeBookModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [resourceModal, setResourceModal] = useState(false);
  const [resourceFile, setResourceFile] = useState(null);
  const [chatText, setChatText] = useState('');
  const [chatType, setChatType] = useState('message');
  const [confirmAction, setConfirmAction] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['mentorship', id],
    queryFn: () => mentorshipService.getById(id),
    refetchInterval: 5000,
  });

  const { data: rewardsData } = useQuery({
    queryKey: ['rewards-overview'],
    queryFn: rewardsService.getOverview,
  });

  const spendingRules = rewardsData?.spendingRules || [];
  const cost30 =
    spendingRules.find((r) => r.activity === 'BOOK_30_MIN_SESSION')?.creditAmount ?? 20;
  const cost60 =
    spendingRules.find((r) => r.activity === 'BOOK_60_MIN_SESSION')?.creditAmount ?? 40;

  const invalidate = async () => {
    await refreshAuth();
    queryClient.invalidateQueries({ queryKey: ['mentorship', id] });
    queryClient.invalidateQueries({ queryKey: ['mentorships'] });
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
    queryClient.invalidateQueries({ queryKey: ['goals'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
    queryClient.invalidateQueries({ queryKey: ['my-achievements'] });
  };

  const completeMutation = useMutation({
    mutationFn: () => mentorshipService.complete(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Mentorship marked as completed!');
      setConfirmAction(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: () => mentorshipService.cancel(id),
    onSuccess: async () => {
      await invalidate();
      toast.info('Mentorship cancelled.');
      setConfirmAction(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const sessionForm = useForm({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      title: '',
      agenda: '',
      scheduledDate: '',
      durationMinutes: 60,
      meetingLink: '',
      meetingDetails: '',
    },
  });

  const selectedDuration = sessionForm.watch('durationMinutes');

  const createSessionMutation = useMutation({
    mutationFn: (vals) => sessionService.create({ mentorshipId: id, ...vals }),
    onSuccess: async (res) => {
      await invalidate();
      toast.success(res.message || 'Session scheduled!');
      setSessionModal(false);
      sessionForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const goalForm = useForm({
    resolver: zodResolver(goalSchema),
    defaultValues: { title: '', description: '', milestonesText: '' },
  });

  const createGoalMutation = useMutation({
    mutationFn: (vals) => {
      const milestones = vals.milestonesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((title) => ({ title, isCompleted: false }));
      return engagementService.createGoal({
        mentorshipId: id,
        targetSkill: mentorship?.skillName || '',
        title: vals.title,
        description: vals.description,
        milestones,
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success('Learning goal created!');
      setGoalModal(false);
      goalForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggleMilestoneMutation = useMutation({
    mutationFn: ({ goalId, milestoneId }) =>
      engagementService.toggleMilestone(goalId, milestoneId),
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteGoalMutation = useMutation({
    mutationFn: (goalId) => engagementService.deleteGoal(goalId),
    onSuccess: () => {
      invalidate();
      toast.success('Learning goal deleted.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reviewForm = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const reviewMutation = useMutation({
    mutationFn: (vals) => engagementService.createReview({ mentorshipId: id, ...vals }),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ['my-reviews'] });
      toast.success('Review submitted! Thank you.');
      setReviewModal(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const postMessageMutation = useMutation({
    mutationFn: (payload) => mentorshipService.postMessage(id, payload),
    onSuccess: () => {
      setChatText('');
      setChatType('message');
      queryClient.invalidateQueries({ queryKey: ['mentorship', id] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const catchupResourceForm = useForm({
    resolver: zodResolver(catchupResourceSchema),
    defaultValues: {
      title: '',
      resourceType: 'recording',
      sessionId: '',
      isMissedSessionCatchup: true,
      url: '',
      notesContent: '',
      description: '',
    },
  });

  const createCatchupResourceMutation = useMutation({
    mutationFn: (vals) => {
      const formData = new FormData();
      formData.append('title', vals.title.trim());
      formData.append('relatedSkill', mentorship?.skillName || 'Mentorship');
      formData.append('mentorshipId', id);
      formData.append('resourceType', vals.resourceType);
      formData.append('isMissedSessionCatchup', String(Boolean(vals.isMissedSessionCatchup)));
      if (vals.sessionId) formData.append('sessionId', vals.sessionId);
      if (vals.url?.trim()) formData.append('url', vals.url.trim());
      if (vals.notesContent?.trim()) formData.append('notesContent', vals.notesContent.trim());
      if (vals.description?.trim()) formData.append('description', vals.description.trim());
      if (resourceFile) formData.append('file', resourceFile);
      return engagementService.createResource(formData);
    },
    onSuccess: async (res) => {
      await invalidate();
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      toast.success(res.message || 'Notes / video resource shared with mentee!');
      setResourceModal(false);
      setResourceFile(null);
      catchupResourceForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const menteeBookSlotMutation = useMutation({
    mutationFn: (payload) => mentorshipService.bookSlot(id, payload),
    onSuccess: async (res) => {
      await invalidate();
      toast.success(res.message || 'Session booked with your mentor!');
      setMenteeBookModal(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const messageCount = data?.mentorship?.messages?.length || 0;
  useEffect(() => {
    if (messageCount > 0) {
      threadBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messageCount]);

  if (isLoading) return <CardSkeleton count={3} />;
  if (isError || !data?.mentorship) {
    return <ErrorState description={getErrorMessage(error)} onRetry={refetch} />;
  }

  const mentorship = data.mentorship;
  const isMentor = String(mentorship.mentor?._id || '') === String(user?._id || '');
  const isLearner = String(mentorship.learner?._id || '') === String(user?._id || '');
  const cohortLearners = mentorship.cohortLearners || [];
  const canChatInWorkspace =
    isMentor ||
    isLearner ||
    cohortLearners.some((l) => String(l._id) === String(user?._id || ''));
  const partner = isMentor ? mentorship.learner : mentorship.mentor;
  const sessions = mentorship.sessions || [];
  const goals = mentorship.goals || [];
  const resources = mentorship.resources || [];
  const messages = mentorship.messages || [];
  const review = mentorship.review;
  const displaySkillName =
    mentorship.skillName &&
    (mentorship.skillName === mentorship.mentor?.headline ||
      mentorship.skillName === mentorship.mentor?.professionOrEducation)
      ? '1:1 Mentorship'
      : mentorship.skillName;

  return (
    <div className="space-y-6">
      <Link
        to="/mentorships"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#4338CA] dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Mentorships
      </Link>

      {/* Header with Subtle Photo Cover */}
      <Card className="overflow-hidden">
        <div className="relative h-24 w-full overflow-hidden bg-[#13256B] sm:h-28">
          <img
            src="/images/skills-workshop.jpg"
            alt="Mentorship workspace background"
            className="animate-hero-zoom h-full w-full object-cover object-center opacity-40"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0F1B4C]/90 via-[#1C3593]/65 to-[#3730A3]/45"
            aria-hidden="true"
          />
        </div>
        <div className="p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div className="flex items-start gap-4">
              <div className="relative z-10 -mt-12 shrink-0 rounded-full bg-white p-1 shadow-md dark:bg-slate-900">
                <Avatar src={partner?.profileImage} name={partner?.fullName} size="lg" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-bold text-[#172033] dark:text-white sm:text-2xl">
                    {displaySkillName} Mentorship
                  </h1>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      STATUS_COLORS[mentorship.status]
                    }`}
                  >
                    {mentorship.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#64748B] tabular-nums dark:text-slate-300">
                  {isMentor ? 'Mentoring' : 'Learning with'}{' '}
                  <Link
                    to={`/profile/${partner?._id}`}
                    className="font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
                  >
                    {partner?.fullName}
                  </Link>{' '}
                  • Started {formatDate(mentorship.startedAt)}
                </p>
                <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
                  <span className="font-medium text-[#172033] dark:text-slate-200">Objective:</span>{' '}
                  {mentorship.learningObjective}
                </p>
              </div>
            </div>

          <div className="flex shrink-0 flex-wrap gap-2 md:max-w-sm md:justify-end">
            {mentorship.status === 'Active' && (
              <>
                {isMentor && (
                  <Button size="sm" onClick={() => setSessionModal(true)}>
                    <Calendar className="h-4 w-4" />
                    Schedule Session
                  </Button>
                )}
                {isLearner && (
                  <Button size="sm" onClick={() => setMenteeBookModal(true)}>
                    <Calendar className="h-4 w-4" />
                    Book Session Slot
                  </Button>
                )}
                {isMentor && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      catchupResourceForm.reset({
                        title: '',
                        resourceType: 'recording',
                        sessionId: sessions[0]?._id || '',
                        isMissedSessionCatchup: true,
                        url: '',
                        notesContent: '',
                        description: '',
                      });
                      setResourceFile(null);
                      setResourceModal(true);
                    }}
                  >
                    <Video className="h-4 w-4" />
                    Add Notes / Video
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setConfirmAction('complete')}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Completed
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmAction('cancel')}
                >
                  Cancel
                </Button>
              </>
            )}

            {mentorship.status === 'Completed' && isLearner && !review && (
              <Button size="sm" onClick={() => setReviewModal(true)}>
                <Star className="h-4 w-4" />
                Leave Mentor Review
              </Button>
            )}
            </div>
          </div>
        </div>
      </Card>

      {/* Interaction Chat & Learning Goals (Balanced 2-Column Workspace) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Mentor & Learners Shared Workspace Chat */}
        <Card className="flex flex-col p-6 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                <MessageSquare className="h-4.5 w-4.5 text-[#4338CA]" />
                Mentor &amp; Learners Workspace Chat ({messages.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                Shared group discussion for {mentorship.mentor?.fullName} and all learners under
                this mentor ({cohortLearners.length}{' '}
                {cohortLearners.length === 1 ? 'learner' : 'learners'}).
              </p>
            </div>
            <div className="flex items-center gap-2">
              {partner?._id && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openChatWithUser(partner._id)}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  1:1 Chatbox
                </Button>
              )}
              <Badge variant="indigo">
                <Users className="h-3 w-3" />
                Cohort Workspace
              </Badge>
            </div>
          </div>

          {/* Mentor & Learners Strip */}
          <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="mr-1 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
              Members:
            </span>
            {mentorship.mentor && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4338CA] dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                {mentorship.mentor.fullName}
                <span className="opacity-75">(Mentor)</span>
              </span>
            )}
            {cohortLearners.map((cl) => {
              const isSelf = String(cl._id) === String(user?._id);
              return (
                <button
                  key={cl._id}
                  type="button"
                  disabled={isSelf}
                  onClick={() => !isSelf && openChatWithUser(cl._id)}
                  title={isSelf ? 'You' : `Start 1:1 DM with ${cl.fullName}`}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    isSelf
                      ? 'border-emerald-200 bg-emerald-50 text-[#15803D] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'cursor-pointer border-[#E5E7EB] bg-white text-[#172033] hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {cl.fullName}
                  {isSelf && <span className="opacity-75">(You)</span>}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-[260px] max-h-[340px] space-y-3 overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
            {messages.length === 0 ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
                <MessageSquare className="h-7 w-7 text-[#4338CA]/60" />
                <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
                  No workspace messages yet. Say hello to {mentorship.mentor?.fullName} and fellow
                  learners!
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = String(msg.sender?._id || msg.sender) === String(user?._id);
                const isMissedUpdate = msg.messageType === 'missed_session_update';
                return (
                  <div
                    key={msg._id}
                    className={`flex items-end gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}
                  >
                    <Avatar src={msg.sender?.profileImage} name={msg.sender?.fullName} size="sm" />
                    <div
                      className={`max-w-[82%] rounded-2xl border px-3.5 py-2.5 text-left ${
                        isMissedUpdate
                          ? 'border-amber-200 bg-amber-50/90 dark:border-amber-900/60 dark:bg-amber-950/40'
                          : isMine
                          ? 'rounded-br-sm border-[#C7D2FE] bg-[#EEF2FF] dark:border-indigo-800/60 dark:bg-indigo-950/60'
                          : 'rounded-bl-sm border-[#E5E7EB] bg-white dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-[#172033] dark:text-white">
                          {msg.sender?.fullName}
                        </span>
                        <Badge
                          variant={msg.senderRole === 'mentor' ? 'indigo' : 'emerald'}
                          className="px-1.5 py-0 text-[10px]"
                        >
                          {msg.senderRole === 'mentor' ? 'Mentor' : 'Learner'}
                        </Badge>
                        {isMissedUpdate && (
                          <Badge variant="amber" className="px-1.5 py-0 text-[10px]">
                            Missed Session Update
                          </Badge>
                        )}
                        <span className="text-[#64748B] tabular-nums dark:text-slate-400">
                          {formatDateTime(msg.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-sm text-[#172033] dark:text-slate-200">
                        {msg.message}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={threadBottomRef} />
          </div>

          {canChatInWorkspace && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                postMessageMutation.mutate({
                  message: chatText.trim(),
                  messageType: chatType,
                });
              }}
              className="mt-4 space-y-2.5"
            >
              {isMentor && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#64748B]">Tag:</span>
                  <button
                    type="button"
                    onClick={() => setChatType('message')}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 font-medium ${
                      chatType === 'message'
                        ? 'bg-[#4338CA] text-white'
                        : 'border border-[#E5E7EB] text-[#64748B] dark:border-slate-700'
                    }`}
                  >
                    General Message
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatType('missed_session_update')}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 font-medium ${
                      chatType === 'missed_session_update'
                        ? 'bg-amber-600 text-white'
                        : 'border border-[#E5E7EB] text-[#64748B] dark:border-slate-700'
                    }`}
                  >
                    Missed Session Update
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={
                    isMentor
                      ? 'Message all your learners, share session recap, or answer doubts...'
                      : 'Ask doubts or interact with your mentor and fellow learners...'
                  }
                  className="min-w-0 flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <Button
                  type="submit"
                  loading={postMessageMutation.isPending}
                  disabled={!chatText.trim()}
                >
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* Learning Goals & Milestones */}
        <Card className="flex flex-col p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                <Target className="h-4.5 w-4.5 text-[#15803D]" />
                Learning Goals &amp; Milestones
              </h2>
              <p className="text-xs text-[#64748B]">
                Break your learning objective into trackable milestones.
              </p>
            </div>
            {mentorship.status === 'Active' && (
              <Button size="sm" variant="outline" onClick={() => setGoalModal(true)}>
                <Plus className="h-4 w-4" />
                Add Goal
              </Button>
            )}
          </div>

          {goals.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F8F9FC] px-5 py-6 text-center dark:border-slate-700 dark:bg-slate-800/30">
              <LearningProgressIllustration className="mb-2 h-24 w-auto" />
              <h3 className="text-sm font-semibold text-[#172033] dark:text-white">
                No learning goals added yet
              </h3>
              <p className="mt-1 max-w-xs text-xs text-[#64748B] dark:text-slate-400">
                Create a learning goal with milestones to measure progress together.
              </p>
            </div>
          ) : (
            <div className="max-h-[400px] space-y-4 overflow-y-auto pr-1">
              {goals.map((goal) => (
                <div
                  key={goal._id}
                  className="rounded-xl border border-[#E5E7EB] p-4 dark:border-slate-800"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[#172033] dark:text-white">{goal.title}</h3>
                        <Badge
                          variant={goal.progress === 100 ? 'emerald' : 'indigo'}
                          className="tabular-nums"
                        >
                          {goal.progress}% complete
                        </Badge>
                      </div>
                      {goal.description && (
                        <p className="mt-1 text-xs text-[#64748B]">{goal.description}</p>
                      )}
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#4338CA] transition-all"
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>
                    </div>
                    {goal.user === user?._id && (
                      <button
                        type="button"
                        onClick={() => deleteGoalMutation.mutate(goal._id)}
                        className="rounded-lg p-1.5 text-[#64748B] hover:text-rose-600 cursor-pointer"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {goal.milestones.map((m) => (
                      <button
                        key={m._id}
                        type="button"
                        disabled={goal.user !== user?._id}
                        onClick={() =>
                          toggleMilestoneMutation.mutate({ goalId: goal._id, milestoneId: m._id })
                        }
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[#F8F9FC] dark:hover:bg-slate-800/50 disabled:cursor-default cursor-pointer"
                      >
                        {m.isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                        )}
                        <span
                          className={
                            m.isCompleted
                              ? 'text-[#64748B] line-through'
                              : 'text-[#172033] dark:text-slate-200'
                          }
                        >
                          {m.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Linked Sessions & Shared Resources */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Calendar className="h-4.5 w-4.5 text-[#4338CA]" />
              Sessions ({sessions.length})
            </h2>
            <Link to="/sessions" className="text-xs font-medium text-[#4338CA] hover:underline">
              {isMentor ? 'Manage all' : 'View history'}
            </Link>
          </div>
          {sessions.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              {isMentor
                ? 'No sessions scheduled yet.'
                : 'No sessions scheduled by your mentor yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => (
                <div
                  key={s._id}
                  className="rounded-xl border border-[#E5E7EB] p-3.5 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#172033] dark:text-white">{s.title}</p>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        STATUS_COLORS[s.status]
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                    {formatDateTime(s.scheduledDate)} • {s.durationMinutes} min
                  </p>
                  {s.meetingLink && ['Scheduled', 'Rescheduled'].includes(s.status) && (
                    <a
                      href={s.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline"
                    >
                      Join Meeting Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                <FolderOpen className="h-4.5 w-4.5 text-[#4338CA]" />
                Notes, Videos &amp; Catch-up Resources ({resources.length})
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                {isMentor
                  ? 'Upload notes, slides, or video recordings if a session was missed.'
                  : 'Notes, slides, and video recordings uploaded by your mentor.'}
              </p>
            </div>
            {isMentor && mentorship.status === 'Active' ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  catchupResourceForm.reset({
                    title: '',
                    resourceType: 'recording',
                    sessionId: sessions[0]?._id || '',
                    isMissedSessionCatchup: true,
                    url: '',
                    notesContent: '',
                    description: '',
                  });
                  setResourceFile(null);
                  setResourceModal(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Notes / Video
              </Button>
            ) : (
              <Link to="/resources" className="text-xs font-medium text-[#4338CA] hover:underline">
                All resources
              </Link>
            )}
          </div>
          {resources.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              {isMentor
                ? 'No notes or video recordings uploaded yet. Use "Add Notes / Video" if your mentee missed a session.'
                : 'No notes or video recordings uploaded by your mentor yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {resources.map((res) => (
                <div
                  key={res._id}
                  className="rounded-xl border border-[#E5E7EB] p-3.5 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-semibold text-[#172033] dark:text-white">{res.title}</p>
                    <Badge variant="neutral" className="capitalize">
                      {res.resourceType}
                    </Badge>
                    {res.isMissedSessionCatchup && (
                      <Badge variant="amber">Missed Session Catch-up</Badge>
                    )}
                  </div>
                  {res.session && (
                    <p className="mt-1 text-[11px] font-medium text-[#4338CA] dark:text-indigo-300">
                      Session: {res.session.title} ({formatDate(res.session.scheduledDate)})
                    </p>
                  )}
                  {res.description && (
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-300">
                      {res.description}
                    </p>
                  )}
                  {res.notesContent && (
                    <div className="mt-2 rounded-lg border border-[#E5E7EB] bg-[#F8F9FC] p-2.5 text-xs whitespace-pre-line text-[#172033] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                      {res.notesContent}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {res.url && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline"
                      >
                        {['video', 'recording'].includes(res.resourceType) ? (
                          <Video className="h-3.5 w-3.5" />
                        ) : (
                          <ExternalLink className="h-3.5 w-3.5" />
                        )}
                        {['video', 'recording'].includes(res.resourceType)
                          ? 'Watch Video / Recording'
                          : 'Open Link'}
                      </a>
                    )}
                    {res.fileUrl && (
                      <a
                        href={res.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {res.fileName || 'Open Uploaded File'}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {review && (
        <Card className="p-6">
          <h2 className="mb-3 font-display text-base font-semibold text-[#172033] dark:text-white">
            Mentorship Review
          </h2>
          <StarRating rating={review.rating} size="md" />
          <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300">{review.comment}</p>
        </Card>
      )}

      {/* Schedule Session Modal */}
      <Modal
        isOpen={sessionModal}
        onClose={() => setSessionModal(false)}
        title="Schedule Mentorship Session"
      >
        <form
          onSubmit={sessionForm.handleSubmit((vals) => createSessionMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Session Title"
            required
            placeholder="e.g. Architecture Review & Next Steps"
            error={sessionForm.formState.errors.title?.message}
            {...sessionForm.register('title')}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Date & Time"
              type="datetime-local"
              required
              error={sessionForm.formState.errors.scheduledDate?.message}
              {...sessionForm.register('scheduledDate')}
            />
            <Select label="Duration" {...sessionForm.register('durationMinutes')}>
              <option value="30">30 minutes (Free for learner)</option>
              <option value="60">60 minutes (Free for learner)</option>
            </Select>
          </div>
          <Input
            label="Meeting Link"
            placeholder="https://meet.jit.si/..."
            {...sessionForm.register('meetingLink')}
          />
          <Textarea
            label="Agenda / Meeting Notes"
            rows={3}
            placeholder="Topics to cover..."
            {...sessionForm.register('agenda')}
          />
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between font-semibold text-[#172033] dark:text-white">
              <span className="flex items-center gap-1.5">
                <Coins className="h-3.5 w-3.5 text-[#15803D]" />
                Active Mentorship Session
              </span>
              <span className="tabular-nums text-[#15803D] dark:text-emerald-400">Free (0 credits)</span>
            </div>
            <p className="mt-1 text-[#15803D] dark:text-emerald-300">
              {isLearner
                ? 'Active mentorship sessions are free — 0 credits will be deducted from your wallet.'
                : 'Learner pays 0 credits for active mentorship sessions. You still earn mentor completion credits.'}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSessionModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createSessionMutation.isPending}>
              {isLearner ? 'Book Session (Free)' : 'Schedule Session'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={goalModal} onClose={() => setGoalModal(false)} title="Add Learning Goal">
        <form
          onSubmit={goalForm.handleSubmit((vals) => createGoalMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Goal Title"
            required
            placeholder="e.g. Build REST API with JWT Auth"
            error={goalForm.formState.errors.title?.message}
            {...goalForm.register('title')}
          />
          <Textarea
            label="Description"
            rows={2}
            placeholder="Optional context..."
            {...goalForm.register('description')}
          />
          <Textarea
            label="Milestones (one per line)"
            rows={4}
            required
            placeholder={'Design Mongoose schemas\nImplement auth middleware\nWrite frontend forms'}
            error={goalForm.formState.errors.milestonesText?.message}
            {...goalForm.register('milestonesText')}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setGoalModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createGoalMutation.isPending}>
              Create Goal
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={reviewModal}
        onClose={() => setReviewModal(false)}
        title={`Review ${mentorship.mentor?.fullName}`}
      >
        <form
          onSubmit={reviewForm.handleSubmit((vals) => reviewMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Rating (1 to 5)"
            type="number"
            min="1"
            max="5"
            required
            error={reviewForm.formState.errors.rating?.message}
            {...reviewForm.register('rating')}
          />
          <Textarea
            label="Feedback"
            rows={4}
            required
            placeholder="Share what was helpful about this mentorship..."
            error={reviewForm.formState.errors.comment?.message}
            {...reviewForm.register('comment')}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={reviewMutation.isPending}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={resourceModal}
        onClose={() => setResourceModal(false)}
        title="Upload Session Notes or Video"
        subtitle="Share missed-session catch-up notes, slides, or recording links directly with your mentee."
      >
        <form
          onSubmit={catchupResourceForm.handleSubmit((vals) =>
            createCatchupResourceMutation.mutate(vals)
          )}
          className="space-y-4"
        >
          <Input
            label="Title"
            required
            placeholder="e.g. Week 2 Catch-up: React Hooks Recording & Notes"
            error={catchupResourceForm.formState.errors.title?.message}
            {...catchupResourceForm.register('title')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Material Type" {...catchupResourceForm.register('resourceType')}>
              <option value="recording">Missed Session Recording</option>
              <option value="video">Video Tutorial / Loom</option>
              <option value="notes">Written Session Notes</option>
              <option value="document">PDF / Slides / Document</option>
              <option value="link">Reference Link</option>
            </Select>
            <Select label="Linked Session (optional)" {...catchupResourceForm.register('sessionId')}>
              <option value="">General / No specific session</option>
              {sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.title} ({s.status} • {formatDate(s.scheduledDate)})
                </option>
              ))}
            </Select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-[#4338CA]"
              {...catchupResourceForm.register('isMissedSessionCatchup')}
            />
            Mark as Missed Session Catch-up (notifies mentee immediately)
          </label>

          <Textarea
            label="Session Notes / Key Takeaways"
            rows={4}
            placeholder="Write summary notes, action items, or topics covered during the missed session..."
            {...catchupResourceForm.register('notesContent')}
          />

          <Input
            label="Video / Recording / Study URL (optional)"
            placeholder="https://youtube.com/... or https://loom.com/... or Google Drive link"
            {...catchupResourceForm.register('url')}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#172033] dark:text-slate-300">
              Upload Notes File or Video Clip (optional, up to 25MB)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.mp4,.webm,.mov"
              onChange={(e) => setResourceFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#EEF2FF] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#4338CA] hover:file:bg-[#E0E7FF]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResourceModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createCatchupResourceMutation.isPending}>
              Share with Mentee
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={menteeBookModal}
        onClose={() => setMenteeBookModal(false)}
        title={`Book a Session with ${mentorship.mentor?.fullName}`}
        subtitle="Pick one of your mentor's open date & time slots to book a 1:1 session."
      >
        <MentorAvailabilityBooking
          profile={{
            ...(mentorship.mentor || {}),
            bookedSlots: mentorship.mentorBookedSlots || [],
          }}
          isOwnProfile={false}
          canRequestMentorship
          activeMentorship={mentorship}
          creditBalance={wallet?.balance ?? 0}
          cost30={cost30}
          cost60={cost60}
          bookingLoading={menteeBookSlotMutation.isPending}
          onDirectBookSlot={(slotConfig) => menteeBookSlotMutation.mutate(slotConfig)}
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() =>
          confirmAction === 'complete' ? completeMutation.mutate() : cancelMutation.mutate()
        }
        loading={completeMutation.isPending || cancelMutation.isPending}
        variant={confirmAction === 'complete' ? 'primary' : 'danger'}
        title={confirmAction === 'complete' ? 'Complete mentorship?' : 'Cancel mentorship?'}
        description={
          confirmAction === 'complete'
            ? 'Marking this mentorship complete allows the learner to submit a final review.'
            : 'Cancelling will close this mentorship and cancel any scheduled upcoming sessions.'
        }
        confirmLabel={confirmAction === 'complete' ? 'Mark Completed' : 'Cancel Mentorship'}
      />
    </div>
  );
};
