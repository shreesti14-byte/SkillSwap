import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Calendar,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Edit3,
  ExternalLink,
  GraduationCap,
  List,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Video,
  X,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  mentorshipService,
  requestService,
  rewardsService,
  sessionService,
  userService,
} from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const createSessionSchema = z.object({
  mentorshipId: z.string().optional().default(''),
  learnerId: z.string().optional().default(''),
  skillName: z.string().max(120).optional().default(''),
  title: z.string().min(3, 'Title is required (min 3 characters)').max(140),
  scheduledDate: z.string().min(1, 'Date and time required'),
  durationMinutes: z.coerce.number().min(15).max(240),
  meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).default('Online Video'),
  meetingLink: z.string().max(500).optional().default(''),
  meetingDetails: z.string().max(500).optional().default(''),
  agenda: z.string().max(1000).optional().default(''),
});

const rescheduleSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(140),
  skillName: z.string().max(120).optional().default(''),
  scheduledDate: z.string().min(1, 'New date and time required'),
  durationMinutes: z.coerce.number().min(15).max(240),
  meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).default('Online Video'),
  meetingLink: z.string().max(500).optional().default(''),
  meetingDetails: z.string().max(500).optional().default(''),
  agenda: z.string().max(1000).optional().default(''),
  rescheduleReason: z.string().max(300).optional().default(''),
});

const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5, 'Feedback must be at least 5 characters').max(800),
});

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toDateKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const toLocalInputValue = (date) => {
  const dt = new Date(date);
  return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const getPresetDateTime = (preset) => {
  const now = new Date();
  const target = new Date(now);
  if (preset === 'tomorrow-evening') {
    target.setDate(now.getDate() + 1);
    target.setHours(18, 0, 0, 0);
  } else if (preset === 'weekend-morning') {
    const day = now.getDay();
    const daysUntilSat = (6 - day + 7) % 7 || 7;
    target.setDate(now.getDate() + daysUntilSat);
    target.setHours(11, 0, 0, 0);
  } else {
    target.setHours(now.getHours() + 2, 0, 0, 0);
  }
  return toLocalInputValue(target);
};

const generateJitsiUrl = (title = 'mentorship') => {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 20) || 'session';
  const rand = Math.random().toString(36).slice(2, 8);
  return `https://meet.jit.si/skillswap-${slug}-${rand}`;
};

export const SessionsPage = () => {
  const { user, wallet, skills = [], refreshAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const isLearnerOnly = user?.mode === 'learner';
  const isMentorCapable = ['mentor', 'both'].includes(user?.mode) || user?.role === 'admin';
  const teachSkills = useMemo(() => skills.filter((s) => s.type === 'teach'), [skills]);

  const [tab, setTab] = useState('upcoming');
  const [viewMode, setViewMode] = useState('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState(() => toDateKey(new Date()));

  const [createOpen, setCreateOpen] = useState(false);
  const [scheduleMode, setScheduleMode] = useState('mentorship'); // 'mentorship' | 'learner' | 'open_slot'
  const [confirmBookingTarget, setConfirmBookingTarget] = useState(null);
  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [quizTarget, setQuizTarget] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [quizResult, setQuizResult] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => sessionService.getAll(),
  });

  const { data: mentorshipsData } = useQuery({
    queryKey: ['mentorships', 'Active'],
    queryFn: () => mentorshipService.getAll({ status: 'Active' }),
  });

  const { data: receivedRequestsData } = useQuery({
    queryKey: ['requests-received', 'Pending'],
    queryFn: () => requestService.getReceived('Pending'),
    enabled: isMentorCapable,
  });

  const { data: learnersData } = useQuery({
    queryKey: ['learners-directory-for-sessions'],
    queryFn: () => userService.getUsers({ mode: 'learner', limit: 50 }),
    enabled: isMentorCapable,
  });

  const { data: rewardsData } = useQuery({
    queryKey: ['rewards-overview'],
    queryFn: rewardsService.getOverview,
  });

  const { data: quizData, isLoading: quizLoading } = useQuery({
    queryKey: ['session-quiz', quizTarget?._id],
    queryFn: () => sessionService.getQuiz(quizTarget._id),
    enabled: Boolean(quizTarget?._id),
  });

  useEffect(() => {
    if (quizData?.quiz?.questions) {
      setQuizAnswers(new Array(quizData.quiz.questions.length).fill(-1));
    }
  }, [quizData]);

  const activeMentorships = mentorshipsData?.mentorships || [];
  const pendingRequests = (receivedRequestsData?.requests || []).filter(
    (r) => r.status === 'Pending'
  );
  const availableLearners = useMemo(
    () =>
      (learnersData?.users || []).filter(
        (u) =>
          String(u._id) !== String(user?._id) &&
          u.role !== 'admin' &&
          ['learner', 'both'].includes(u.mode)
      ),
    [learnersData, user?._id]
  );

  const spendingRules = rewardsData?.spendingRules || [];
  const cost30 =
    spendingRules.find((r) => r.activity === 'BOOK_30_MIN_SESSION')?.creditAmount ?? 20;
  const cost60 =
    spendingRules.find((r) => r.activity === 'BOOK_60_MIN_SESSION')?.creditAmount ?? 40;

  const invalidate = async () => {
    await refreshAuth();
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
    queryClient.invalidateQueries({ queryKey: ['mentorships'] });
    queryClient.invalidateQueries({ queryKey: ['requests-received'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
    queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['my-achievements'] });
  };

  const createForm = useForm({
    resolver: zodResolver(createSessionSchema),
    defaultValues: {
      mentorshipId: '',
      learnerId: '',
      skillName: '',
      title: '',
      scheduledDate: '',
      durationMinutes: 60,
      meetingMode: 'Online Video',
      meetingLink: '',
      meetingDetails: '',
      agenda: '',
    },
  });

  const selectedMentorshipId = createForm.watch('mentorshipId');
  const selectedDuration = createForm.watch('durationMinutes');
  const selectedMeetingMode = createForm.watch('meetingMode');
  const selectedTitle = createForm.watch('title');
  const selectedMentorship = activeMentorships.find((m) => m._id === selectedMentorshipId);
  const isBookingAsLearner =
    scheduleMode === 'mentorship' && selectedMentorship?.learner?._id === user?._id;
  const estimatedCost =
    scheduleMode === 'open_slot' ? (Number(selectedDuration) <= 30 ? cost30 : cost60) : 0;
  const currentBalance = wallet?.balance ?? 0;
  const remainingBalance = currentBalance - estimatedCost;
  const insufficientBalance = isBookingAsLearner && estimatedCost > currentBalance;

  const rescheduleForm = useForm({
    resolver: zodResolver(rescheduleSchema),
  });

  const feedbackForm = useForm({
    resolver: zodResolver(feedbackSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const openCreateModal = (presetDateKey = '') => {
    const defaultMode =
      activeMentorships.length > 0
        ? 'mentorship'
        : isMentorCapable
        ? availableLearners.length > 0
          ? 'learner'
          : 'open_slot'
        : 'mentorship';
    setScheduleMode(defaultMode);

    let initialDate = getPresetDateTime('tomorrow-evening');
    if (presetDateKey) {
      initialDate = `${presetDateKey}T18:00`;
    }

    createForm.reset({
      mentorshipId: activeMentorships[0]?._id || '',
      learnerId: availableLearners[0]?._id || '',
      skillName: teachSkills[0]?.name || activeMentorships[0]?.skillName || '',
      title: '',
      scheduledDate: initialDate,
      durationMinutes: 60,
      meetingMode: 'Online Video',
      meetingLink: generateJitsiUrl('mentorship'),
      meetingDetails: '',
      agenda: '',
    });
    setCreateOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      if (isMentorCapable) {
        openCreateModal();
      }
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isMentorCapable]);

  const acceptAndScheduleMutation = useMutation({
    mutationFn: (requestId) => requestService.accept(requestId),
    onSuccess: async (res) => {
      await invalidate();
      toast.success('Request accepted! Now schedule your first session.');
      const newMentorship = res.mentorship;
      if (newMentorship?._id) {
        setScheduleMode('mentorship');
        createForm.reset({
          mentorshipId: newMentorship._id,
          learnerId: '',
          skillName: newMentorship.skillName || '',
          title: `${newMentorship.skillName || 'Mentorship'} Kickoff Session`,
          scheduledDate: getPresetDateTime('tomorrow-evening'),
          durationMinutes: 60,
          meetingMode: 'Online Video',
          meetingLink: generateJitsiUrl(newMentorship.skillName || 'session'),
          meetingDetails: '',
          agenda: '',
        });
        setCreateOpen(true);
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createMutation = useMutation({
    mutationFn: (vals) => {
      const payload = {
        title: vals.title,
        scheduledDate: vals.scheduledDate,
        durationMinutes: Number(vals.durationMinutes),
        meetingMode: vals.meetingMode,
        meetingLink: vals.meetingLink || '',
        meetingDetails: vals.meetingDetails || '',
        agenda: vals.agenda || '',
        skillName: vals.skillName || '',
      };

      if (scheduleMode === 'mentorship') {
        if (!vals.mentorshipId) {
          throw new Error('Please select an active mentorship.');
        }
        payload.mentorshipId = vals.mentorshipId;
      } else if (scheduleMode === 'learner') {
        if (!vals.learnerId) {
          throw new Error('Please select a learner to invite.');
        }
        payload.learnerId = vals.learnerId;
      } else {
        payload.isOpenSlot = true;
      }

      return sessionService.create(payload);
    },
    onSuccess: async (res) => {
      await invalidate();
      toast.success(res.message || 'Session scheduled!');
      setCreateOpen(false);
      createForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const confirmBookingMutation = useMutation({
    mutationFn: (id) => sessionService.confirmBooking(id),
    onSuccess: async (res) => {
      await invalidate();
      toast.success(res.message || 'Booking confirmed!');
      setConfirmBookingTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => sessionService.update(id, payload),
    onSuccess: async (res) => {
      await invalidate();
      toast.success(res.message || 'Session updated.');
      setRescheduleTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) => sessionService.cancel(id, reason),
    onSuccess: async (res) => {
      await invalidate();
      toast.info(res.message || 'Session cancelled.');
      setCancelTarget(null);
      setCancelReason('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const feedbackMutation = useMutation({
    mutationFn: ({ id, values }) => sessionService.submitFeedback(id, values),
    onSuccess: async (res) => {
      await invalidate();
      toast.success(res.message || 'Session feedback submitted!');
      setFeedbackTarget(null);
      feedbackForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const submitQuizMutation = useMutation({
    mutationFn: ({ id, answers }) => sessionService.submitQuiz(id, answers),
    onSuccess: async (res) => {
      setQuizResult(res);
      await invalidate();
      if (res.creditsAwarded > 0) {
        toast.success(res.message);
      } else if (res.passed) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const sessions = data?.sessions || [];

  const counts = useMemo(
    () => ({
      upcoming: sessions.filter((s) => ['Scheduled', 'Rescheduled'].includes(s.status)).length,
      openSlots: sessions.filter(
        (s) => s.isOpenSlot && !s.learner && ['Scheduled', 'Rescheduled'].includes(s.status)
      ).length,
      completed: sessions.filter((s) => s.status === 'Completed').length,
      cancelled: sessions.filter((s) => s.status === 'Cancelled').length,
    }),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sessions.filter((s) => {
      const matchesTab =
        tab === 'all'
          ? true
          : tab === 'upcoming'
          ? ['Scheduled', 'Rescheduled'].includes(s.status)
          : tab === 'open'
          ? s.isOpenSlot && !s.learner && ['Scheduled', 'Rescheduled'].includes(s.status)
          : tab === 'completed'
          ? s.status === 'Completed'
          : s.status === 'Cancelled';

      if (!matchesTab) return false;
      if (!q) return true;

      const skillLabel = s.mentorship?.skillName || s.skillName || '';
      const partnerName =
        String(s.mentor?._id) === String(user?._id)
          ? s.learner?.fullName || 'Open Slot'
          : s.mentor?.fullName || '';

      return (
        s.title?.toLowerCase().includes(q) ||
        skillLabel.toLowerCase().includes(q) ||
        partnerName.toLowerCase().includes(q) ||
        (s.agenda || '').toLowerCase().includes(q)
      );
    });
  }, [sessions, tab, searchTerm, user?._id]);

  const sessionsByDay = useMemo(() => {
    const map = new Map();
    sessions.forEach((s) => {
      const k = toDateKey(s.scheduledDate);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(s);
    });
    return map;
  }, [sessions]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayIdx; i += 1) cells.push(null);
    for (let day = 1; day <= totalDays; day += 1) {
      const d = new Date(year, month, day);
      cells.push({
        day,
        key: toDateKey(d),
        sessions: sessionsByDay.get(toDateKey(d)) || [],
      });
    }
    return cells;
  }, [calendarMonth, sessionsByDay]);

  const selectedDaySessions = sessionsByDay.get(selectedDayKey) || [];

  const openReschedule = (session) => {
    rescheduleForm.reset({
      title: session.title || '',
      skillName: session.skillName || session.mentorship?.skillName || '',
      scheduledDate: toLocalInputValue(session.scheduledDate),
      durationMinutes: session.durationMinutes || 60,
      meetingMode: session.meetingMode || 'Online Video',
      meetingLink: session.meetingLink || '',
      meetingDetails: session.meetingDetails || '',
      agenda: session.agenda || '',
      rescheduleReason: '',
    });
    setRescheduleTarget(session);
  };

  const handleCopyMeetingLink = async (link) => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Meeting link copied!');
    } catch {
      toast.info(link);
    }
  };

  const getPaymentBadge = (session) => {
    if (session.isOpenSlot && !session.learner) {
      return <Badge variant="indigo">Open Slot ({session.creditCost} cr)</Badge>;
    }
    if (session.mentorship && (session.paymentStatus === 'free' || session.paymentStatus === 'pending_confirmation')) {
      return <Badge variant="emerald">Active Session • Free</Badge>;
    }
    if (session.paymentStatus === 'free') {
      return <Badge variant="emerald">Free Session (0 cr)</Badge>;
    }
    if (session.paymentStatus === 'pending_confirmation') {
      return <Badge variant="amber">Confirmation Needed ({session.creditCost} cr)</Badge>;
    }
    if (session.paymentStatus === 'paid') {
      return <Badge variant="indigo">Escrowed ({session.creditCost} cr)</Badge>;
    }
    if (session.paymentStatus === 'released') {
      return session.creditCost > 0 ? (
        <Badge variant="emerald">Credits Released ({session.creditCost} cr)</Badge>
      ) : (
        <Badge variant="emerald">Completed</Badge>
      );
    }
    if (session.paymentStatus === 'refunded') {
      return <Badge variant="neutral">Refunded</Badge>;
    }
    return null;
  };

  const renderSessionActions = (session, compact = false) => {
    const isMentor = String(session.mentor?._id || session.mentor) === String(user?._id);
    const isLearner = String(session.learner?._id || session.learner) === String(user?._id);
    const isEditable = ['Scheduled', 'Rescheduled'].includes(session.status);
    const needsConfirmation =
      isLearner && !session.mentorship && session.paymentStatus === 'pending_confirmation' && isEditable;
    const canSubmitFeedback =
      isLearner && session.status === 'Completed' && !session.learnerFeedback?.submittedAt;
    const canTakeQuiz =
      isLearner && session.status === 'Completed' && !session.learnerQuizResult?.passed;
    const quizPassed = isLearner && session.status === 'Completed' && session.learnerQuizResult?.passed;
    const canComplete =
      isEditable &&
      !(
        session.paymentStatus === 'pending_confirmation' &&
        session.creditCost > 0 &&
        session.learner &&
        !session.mentorship
      );

    return (
      <div className="flex flex-wrap items-center gap-2">
        {needsConfirmation && (
          <Button size="sm" onClick={() => setConfirmBookingTarget(session)}>
            <ShieldCheck className="h-3.5 w-3.5" />
            Confirm &amp; Pay ({session.creditCost} cr)
          </Button>
        )}

        {canTakeQuiz && (
          <Button
            size="sm"
            onClick={() => {
              setQuizResult(null);
              setQuizAnswers([]);
              setQuizTarget(session);
            }}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Take Session Quiz (+15 cr)
          </Button>
        )}

        {quizPassed && (
          <Badge variant="emerald" className="tabular-nums">
            <CheckCircle2 className="h-3 w-3" />
            Quiz Passed ({session.learnerQuizResult.score}/{session.learnerQuizResult.total} • +
            {session.learnerQuizResult.creditsAwarded || 15} cr)
          </Badge>
        )}

        {canSubmitFeedback && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              feedbackForm.reset({ rating: 5, comment: '' });
              setFeedbackTarget(session);
            }}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            Submit Feedback (+5 cr)
          </Button>
        )}

        {isLearner && session.mentorship && (
          <Link to={`/mentorships/${session.mentorship._id || session.mentorship}`}>
            <Button size="sm" variant="outline">
              Workspace &amp; Notes
            </Button>
          </Link>
        )}

        {isEditable && isMentor && (
          <>
            <Button size="sm" variant="outline" onClick={() => openReschedule(session)}>
              <RefreshCw className="h-3.5 w-3.5" />
              {compact ? 'Edit' : 'Reschedule / Edit'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!canComplete || updateMutation.isPending}
              title={
                !canComplete
                  ? 'Learner must confirm & pay credits before completing'
                  : 'Mark session completed'
              }
              onClick={() =>
                updateMutation.mutate({
                  id: session._id,
                  payload: { status: 'Completed' },
                })
              }
            >
              <Check className="h-3.5 w-3.5" />
              Complete
            </Button>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Cancel session"
              title="Cancel session"
              onClick={() => {
                setCancelReason('');
                setCancelTarget(session);
              }}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"
            >
              <X className="h-4 w-4" />
              {!compact && <span>Cancel</span>}
            </Button>
          </>
        )}
      </div>
    );
  };

  const renderSessionCard = (session) => {
    const isMentor = String(session.mentor?._id || session.mentor) === String(user?._id);
    const isOpenUnbooked = session.isOpenSlot && !session.learner;
    const partner = isMentor ? session.learner : session.mentor;
    const rawSkill = session.mentorship?.skillName || session.skillName || 'Mentorship';
    const skillLabel =
      rawSkill === session.mentor?.headline || rawSkill === session.mentor?.professionOrEducation
        ? '1:1 Mentorship'
        : rawSkill;

    return (
      <Card key={session._id} className="p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            {isOpenUnbooked ? (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300">
                <Users className="h-5 w-5" />
              </div>
            ) : (
              <Avatar src={partner?.profileImage} name={partner?.fullName} size="md" />
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-[#172033] dark:text-white">{session.title}</h2>
                <Badge variant="indigo">{skillLabel}</Badge>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    STATUS_COLORS[session.status]
                  }`}
                >
                  {session.status}
                </span>
                {getPaymentBadge(session)}
              </div>

              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                {session.isCommunitySession && session.community ? (
                  <span>
                    Community:{' '}
                    <Link
                      to={`/communities/${session.community._id || session.community}`}
                      className="font-medium text-[#4338CA] hover:underline dark:text-indigo-400"
                    >
                      {session.community.name} ({session.community.subject})
                    </Link>
                  </span>
                ) : isOpenUnbooked ? (
                  <span className="font-medium text-[#4338CA] dark:text-indigo-300">
                    Open Mentorship Slot — visible on your Mentor Profile
                  </span>
                ) : (
                  <span>
                    {isMentor ? 'Learner:' : 'Mentor:'}{' '}
                    <Link
                      to={`/profile/${partner?._id}`}
                      className="font-medium text-[#4338CA] hover:underline dark:text-indigo-400"
                    >
                      {partner?.fullName}
                    </Link>
                  </span>
                )}
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDateTime(session.scheduledDate)} ({session.durationMinutes} min)
                </span>
                {session.meetingMode && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Video className="h-3 w-3" />
                      {session.meetingMode}
                    </span>
                  </>
                )}
              </p>

              {session.agenda && (
                <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300">{session.agenda}</p>
              )}
              {session.meetingDetails && (
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                  Note: {session.meetingDetails}
                </p>
              )}
              {session.rescheduleReason && session.status === 'Rescheduled' && (
                <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                  Reschedule note: {session.rescheduleReason}
                </p>
              )}
              {session.cancellationReason && session.status === 'Cancelled' && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  Cancellation reason: {session.cancellationReason}
                </p>
              )}

              {session.meetingLink && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href={session.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#4338CA] transition-colors hover:bg-[#E0E7FF] dark:bg-indigo-950/60 dark:text-indigo-300"
                  >
                    Join Meeting
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyMeetingLink(session.meetingLink)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-3 w-3" />
                    Copy Link
                  </button>
                </div>
              )}

              {session.learnerFeedback?.submittedAt && (
                <p className="mt-2 text-xs font-medium text-[#15803D] dark:text-emerald-400">
                  Learner feedback submitted ({session.learnerFeedback.rating}/5 stars)
                </p>
              )}
            </div>
          </div>

          {renderSessionActions(session)}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Fixed Hero Banner */}
      <PageHeroBanner
        compact
        livePulse
        image="/images/skills-workshop.jpg"
        imageAlt="Collaborative 1:1 coaching session workspace"
        eyebrow="1:1 Calendar & Calls"
        title={isLearnerOnly ? 'My Session History & Schedule' : 'Mentorship Sessions'}
        subtitle={
          isLearnerOnly
            ? 'View your upcoming, scheduled, attended, and cancelled sessions managed by your mentors.'
            : `Schedule, reschedule, or manage 1:1 sessions (${cost30} cr / 30m, ${cost60} cr / 60m). Mentors earn credits upon completion.`
        }
        rightContent={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-2xl border border-white/20 bg-white/10 p-1.5 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'list'
                    ? 'bg-white text-[#1C3593] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                aria-pressed={viewMode === 'calendar'}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'calendar'
                    ? 'bg-white text-[#1C3593] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Calendar
              </button>
            </div>
            {isMentorCapable && (
              <Button variant="hero" onClick={() => openCreateModal()}>
                <Plus className="h-4 w-4" />
                Schedule Session
              </Button>
            )}
          </div>
        }
      />

      {/* Pending Requests Quick Accept Banner for Mentors */}
      {isMentorCapable && pendingRequests.length > 0 && (
        <Card className="border-[#C7D2FE] bg-[#EEF2FF]/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#172033] dark:text-white">
                {pendingRequests.length} learner request
                {pendingRequests.length === 1 ? '' : 's'} waiting for your response
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-300">
                Latest: <span className="font-medium">{pendingRequests[0]?.sender?.fullName}</span>{' '}
                for <span className="font-medium">{pendingRequests[0]?.skillName}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                loading={acceptAndScheduleMutation.isPending}
                onClick={() => acceptAndScheduleMutation.mutate(pendingRequests[0]._id)}
              >
                <Check className="h-3.5 w-3.5" />
                Accept &amp; Schedule
              </Button>
              <Link to="/requests">
                <Button size="sm" variant="outline">
                  View All Requests
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Filter Bar + Tabs */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#E5E7EB] pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
        {viewMode === 'list' ? (
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'upcoming', label: `Upcoming / Scheduled (${counts.upcoming})` },
              ...(isMentorCapable
                ? [{ id: 'open', label: `Open Slots (${counts.openSlots})` }]
                : []),
              {
                id: 'completed',
                label: `${isLearnerOnly ? 'Attended' : 'Completed'} (${counts.completed})`,
              },
              { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
              { id: 'all', label: `All History (${sessions.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            {isMentorCapable
              ? 'Click any date to inspect, reschedule, or add a session.'
              : 'Click any date to view your scheduled, attended, or cancelled session history.'}
          </p>
        )}

        {viewMode === 'list' && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title, skill, partner..."
              aria-label="Search sessions"
              className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs text-[#172033] placeholder-[#64748B] focus:border-[#4338CA] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
          </div>
        )}
      </div>

      {/* Main Content */}
      {isLoading ? (
        <CardSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : viewMode === 'calendar' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#172033] dark:text-white">
                {calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Previous month"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                    )
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Next month"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                    )
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1.5">
                  {w}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) =>
                cell === null ? (
                  <div key={`empty-${idx}`} className="h-16 rounded-xl bg-transparent" />
                ) : (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    className={`flex h-16 cursor-pointer flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors ${
                      selectedDayKey === cell.key
                        ? 'border-[#4338CA] bg-[#EEF2FF] dark:border-indigo-500 dark:bg-indigo-950/60'
                        : 'border-[#E5E7EB] bg-white hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#172033] tabular-nums dark:text-white">
                      {cell.day}
                    </span>
                    {cell.sessions.length > 0 && (
                      <span className="inline-flex items-center rounded-full bg-[#4338CA] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                        {cell.sessions.length}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#172033] dark:text-white">
                Sessions on {selectedDayKey}
              </h3>
              {isMentorCapable && (
                <Button size="sm" variant="outline" onClick={() => openCreateModal(selectedDayKey)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              )}
            </div>
            {selectedDaySessions.length === 0 ? (
              <p className="mt-4 text-xs text-[#64748B]">
                {isMentorCapable ? (
                  <>
                    No sessions scheduled on this date. Click <strong>Add</strong> above to schedule
                    one for {selectedDayKey}.
                  </>
                ) : (
                  `No sessions scheduled on ${selectedDayKey}.`
                )}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {selectedDaySessions.map((s) => (
                  <div
                    key={s._id}
                    className="space-y-2.5 rounded-xl border border-[#E5E7EB] p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#172033] dark:text-white">
                        {s.title}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          STATUS_COLORS[s.status]
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <p className="text-[#64748B] tabular-nums">
                      {formatDateTime(s.scheduledDate)} ({s.durationMinutes}m)
                    </p>
                    {renderSessionActions(s, true)}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          icon={Calendar}
          illustration="calendar"
          title={`No ${
            tab === 'open'
              ? 'open slot'
              : tab === 'completed' && isLearnerOnly
              ? 'attended'
              : tab === 'all'
              ? 'session history'
              : tab
          } sessions`}
          description={
            isMentorCapable
              ? 'Schedule a 1:1 session with a learner, accept a pending request, or publish an open mentorship slot.'
              : activeMentorships.length === 0
              ? 'Send a mentorship request to a mentor first. Sessions scheduled by your mentor will appear here.'
              : 'Sessions scheduled by your mentor will appear here. Visit your mentorship workspace to interact or view catch-up resources.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {isMentorCapable ? (
                <Button onClick={() => openCreateModal()}>
                  <Plus className="h-4 w-4" />
                  Schedule Session
                </Button>
              ) : activeMentorships.length > 0 ? (
                <Link to="/mentorships">
                  <Button variant="outline">Open Mentorship Workspace</Button>
                </Link>
              ) : (
                <Link to="/mentors">
                  <Button>Explore Mentors</Button>
                </Link>
              )}
            </div>
          }
        />
      ) : (
        <div className="space-y-4">{filteredSessions.map(renderSessionCard)}</div>
      )}

      {/* Professional Schedule Session Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Mentorship Session"
        subtitle="Set up a 1:1 call, generate a meeting link, or publish an open session slot."
        size="lg"
      >
        <form
          onSubmit={createForm.handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4"
        >
          {/* Mode Selector Tabs */}
          {isMentorCapable && (
            <div className="grid gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-1.5 dark:border-slate-800 dark:bg-slate-800/60 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setScheduleMode('mentorship')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                  scheduleMode === 'mentorship'
                    ? 'bg-[#4338CA] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#172033] dark:text-slate-300'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Active Mentorship ({activeMentorships.length})
              </button>
              <button
                type="button"
                onClick={() => setScheduleMode('learner')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                  scheduleMode === 'learner'
                    ? 'bg-[#4338CA] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#172033] dark:text-slate-300'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Invite Learner
              </button>
              <button
                type="button"
                onClick={() => setScheduleMode('open_slot')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                  scheduleMode === 'open_slot'
                    ? 'bg-[#4338CA] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#172033] dark:text-slate-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Open Session Slot
              </button>
            </div>
          )}

          {scheduleMode === 'mentorship' && (
            <>
              {activeMentorships.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
                  {isMentorCapable
                    ? 'You have no active mentorships yet. Switch to "Invite Learner" or "Open Session Slot" above to add a session right away!'
                    : 'You do not have an active mentorship yet. Send a mentorship request to a mentor first.'}
                </div>
              ) : (
                <Select
                  label="Active Mentorship"
                  required
                  error={createForm.formState.errors.mentorshipId?.message}
                  {...createForm.register('mentorshipId')}
                >
                  <option value="">Select mentorship...</option>
                  {activeMentorships.map((m) => {
                    const isM = m.mentor?._id === user?._id;
                    const partner = isM ? m.learner : m.mentor;
                    const rawSkill = m.skillName || '';
                    const isHeadlineLeak =
                      rawSkill &&
                      (rawSkill === m.mentor?.headline ||
                        rawSkill === m.mentor?.professionOrEducation);
                    const displaySkill = isHeadlineLeak ? '1:1 Mentorship' : rawSkill || '1:1 Mentorship';
                    return (
                      <option key={m._id} value={m._id}>
                        {partner?.fullName} ({isM ? 'Learner' : 'Mentor'}) — {displaySkill}
                      </option>
                    );
                  })}
                </Select>
              )}
            </>
          )}

          {scheduleMode === 'learner' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Select Learner"
                required
                {...createForm.register('learnerId')}
              >
                <option value="">Choose a learner...</option>
                {availableLearners.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.fullName} {l.headline ? `— ${l.headline.slice(0, 32)}` : ''}
                  </option>
                ))}
              </Select>
              <Input
                label="Skill / Topic"
                placeholder="e.g. React, System Design"
                {...createForm.register('skillName')}
              />
            </div>
          )}

          {scheduleMode === 'open_slot' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/70 p-3 text-xs text-[#1E3A8A] dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
                Open Session Slots appear directly on your public Mentor Profile so any learner can
                book this time slot with credits.
              </div>
              <Input
                label="Skill / Topic"
                placeholder="e.g. Data / AI Engineering, Mock Interview"
                {...createForm.register('skillName')}
              />
            </div>
          )}

          <Input
            label="Session Title"
            required
            placeholder="e.g. Architecture Review & Code Walkthrough"
            error={createForm.formState.errors.title?.message}
            {...createForm.register('title')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Input
                label="Date & Time"
                type="datetime-local"
                required
                error={createForm.formState.errors.scheduledDate?.message}
                {...createForm.register('scheduledDate')}
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    createForm.setValue('scheduledDate', getPresetDateTime('tomorrow-evening'))
                  }
                  className="cursor-pointer rounded-md border border-[#E5E7EB] px-2 py-0.5 text-[11px] font-medium text-[#64748B] hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-700"
                >
                  Tomorrow 6 PM
                </button>
                <button
                  type="button"
                  onClick={() =>
                    createForm.setValue('scheduledDate', getPresetDateTime('weekend-morning'))
                  }
                  className="cursor-pointer rounded-md border border-[#E5E7EB] px-2 py-0.5 text-[11px] font-medium text-[#64748B] hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-700"
                >
                  Saturday 11 AM
                </button>
              </div>
            </div>

            <Select label="Duration" {...createForm.register('durationMinutes')}>
              <option value="30">
                30 minutes{scheduleMode === 'open_slot' ? ` (${cost30} credits)` : ' (Free for learner)'}
              </option>
              <option value="45">
                45 minutes{scheduleMode === 'open_slot' ? ` (${cost60} credits)` : ' (Free for learner)'}
              </option>
              <option value="60">
                60 minutes{scheduleMode === 'open_slot' ? ` (${cost60} credits)` : ' (Free for learner)'}
              </option>
              <option value="90">
                90 minutes{scheduleMode === 'open_slot' ? ` (${cost60} credits)` : ' (Free for learner)'}
              </option>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Meeting Mode" {...createForm.register('meetingMode')}>
              <option value="Online Video">Online Video</option>
              <option value="In-Person">In-Person</option>
              <option value="Async / Chat">Async / Chat</option>
            </Select>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-[#172033] dark:text-slate-200">
                  Meeting Link
                </label>
                {selectedMeetingMode === 'Online Video' && (
                  <button
                    type="button"
                    onClick={() =>
                      createForm.setValue('meetingLink', generateJitsiUrl(selectedTitle))
                    }
                    className="cursor-pointer text-[11px] font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
                  >
                    Generate Jitsi Link
                  </button>
                )}
              </div>
              <Input
                placeholder="https://meet.jit.si/..."
                {...createForm.register('meetingLink')}
              />
            </div>
          </div>

          <Input
            label="Meeting Notes / Location (optional)"
            placeholder="e.g. Share GitHub repo before the call"
            {...createForm.register('meetingDetails')}
          />

          <Textarea
            label="Session Agenda"
            rows={2}
            placeholder="Outline what you will cover during this session..."
            {...createForm.register('agenda')}
          />

          {(selectedMentorship || scheduleMode !== 'mentorship') && (
            <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-4 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/30">
              {scheduleMode === 'open_slot' ? (
                <>
                  <div className="flex items-center justify-between font-semibold text-[#172033] dark:text-white">
                    <span className="flex items-center gap-1.5">
                      <Coins className="h-4 w-4 text-[#4338CA]" />
                      Credit Summary
                    </span>
                    <span>
                      {selectedDuration} min ({estimatedCost} credits)
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#4338CA] dark:text-indigo-300">
                    {`A learner booking this open slot will escrow ${estimatedCost} credits. You earn credits when completed.`}
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between font-semibold text-[#172033] dark:text-white">
                    <span className="flex items-center gap-1.5">
                      <Coins className="h-4 w-4 text-[#4338CA]" />
                      Active Mentorship Session
                    </span>
                    <span className="text-[#15803D] dark:text-emerald-400">
                      Free for Learner (0 credits)
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#4338CA] dark:text-indigo-300">
                    Learners do not pay any credits for active mentorship sessions. You still earn platform reward credits upon completion.
                  </p>
                </>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createMutation.isPending}
              disabled={
                insufficientBalance ||
                (scheduleMode === 'mentorship' && activeMentorships.length === 0) ||
                (scheduleMode === 'learner' && availableLearners.length === 0)
              }
            >
              {isBookingAsLearner
                ? 'Confirm Session (Free)'
                : scheduleMode === 'open_slot'
                ? 'Publish Open Session'
                : 'Schedule Session'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Learner Booking Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(confirmBookingTarget)}
        onClose={() => setConfirmBookingTarget(null)}
        onConfirm={() => confirmBookingMutation.mutate(confirmBookingTarget._id)}
        loading={confirmBookingMutation.isPending}
        variant="primary"
        title={`Confirm "${confirmBookingTarget?.title}"?`}
        description={`Mentor: ${confirmBookingTarget?.mentor?.fullName} • Duration: ${
          confirmBookingTarget?.durationMinutes
        } min • Cost: ${confirmBookingTarget?.creditCost} credits • Your balance: ${
          currentBalance
        } cr • Remaining: ${currentBalance - (confirmBookingTarget?.creditCost || 0)} cr.`}
        confirmLabel={`Pay ${confirmBookingTarget?.creditCost || 0} Credits`}
      />

      {/* Feedback Modal */}
      <Modal
        isOpen={Boolean(feedbackTarget)}
        onClose={() => setFeedbackTarget(null)}
        title="Session Feedback (+5 Credits)"
        subtitle={`Share feedback for "${feedbackTarget?.title}" with ${feedbackTarget?.mentor?.fullName}.`}
      >
        <form
          onSubmit={feedbackForm.handleSubmit((values) =>
            feedbackMutation.mutate({ id: feedbackTarget._id, values })
          )}
          className="space-y-4"
        >
          <Select label="Session Rating" required {...feedbackForm.register('rating')}>
            <option value="5">5 Stars — Excellent</option>
            <option value="4">4 Stars — Helpful</option>
            <option value="3">3 Stars — Good</option>
            <option value="2">2 Stars — Fair</option>
            <option value="1">1 Star — Needs Improvement</option>
          </Select>
          <Textarea
            label="What did you learn or appreciate?"
            rows={3}
            required
            error={feedbackForm.formState.errors.comment?.message}
            {...feedbackForm.register('comment')}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setFeedbackTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={feedbackMutation.isPending}>
              Submit &amp; Earn +5 Credits
            </Button>
          </div>
        </form>
      </Modal>

      {/* Professional Edit & Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Edit / Reschedule: ${rescheduleTarget?.title}`}
        size="lg"
      >
        <form
          onSubmit={rescheduleForm.handleSubmit((vals) =>
            updateMutation.mutate({
              id: rescheduleTarget._id,
              payload: {
                title: vals.title,
                skillName: vals.skillName,
                scheduledDate: vals.scheduledDate,
                durationMinutes: Number(vals.durationMinutes),
                meetingMode: vals.meetingMode,
                meetingLink: vals.meetingLink,
                meetingDetails: vals.meetingDetails,
                agenda: vals.agenda,
                rescheduleReason: vals.rescheduleReason,
                status: 'Rescheduled',
              },
            })
          )}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Session Title"
              required
              error={rescheduleForm.formState.errors.title?.message}
              {...rescheduleForm.register('title')}
            />
            <Input
              label="Skill / Topic"
              {...rescheduleForm.register('skillName')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New Date & Time"
              type="datetime-local"
              required
              error={rescheduleForm.formState.errors.scheduledDate?.message}
              {...rescheduleForm.register('scheduledDate')}
            />
            <Select
              label="Duration"
              disabled={
                rescheduleTarget?.paymentStatus === 'paid' && !rescheduleTarget?.isOpenSlot
              }
              {...rescheduleForm.register('durationMinutes')}
            >
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
              <option value="90">90 minutes</option>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Meeting Mode" {...rescheduleForm.register('meetingMode')}>
              <option value="Online Video">Online Video</option>
              <option value="In-Person">In-Person</option>
              <option value="Async / Chat">Async / Chat</option>
            </Select>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-[#172033] dark:text-slate-200">
                  Meeting Link
                </label>
                <button
                  type="button"
                  onClick={() =>
                    rescheduleForm.setValue(
                      'meetingLink',
                      generateJitsiUrl(rescheduleForm.getValues('title'))
                    )
                  }
                  className="cursor-pointer text-[11px] font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
                >
                  Generate New Link
                </button>
              </div>
              <Input {...rescheduleForm.register('meetingLink')} />
            </div>
          </div>

          <Input label="Meeting Notes" {...rescheduleForm.register('meetingDetails')} />
          <Textarea label="Agenda" rows={2} {...rescheduleForm.register('agenda')} />
          <Input
            label="Reschedule Note / Reason (optional)"
            placeholder="e.g. Moving by 1 hour to accommodate time zone"
            {...rescheduleForm.register('rescheduleReason')}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={updateMutation.isPending}>
              <Edit3 className="h-4 w-4" />
              Save &amp; Reschedule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Session Modal with Optional Reason */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel "${cancelTarget?.title}"?`}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-slate-300">
            Refund policy: 100% credit refund if cancelled by the mentor or with 24+ hours notice;
            50% refund if a learner cancels within 24 hours.
          </p>
          <Textarea
            label="Cancellation Reason (optional)"
            rows={2}
            placeholder="Let your partner know why you are cancelling..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep Session
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              onClick={() =>
                cancelMutation.mutate({ id: cancelTarget._id, reason: cancelReason })
              }
            >
              Confirm Cancellation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Post-Session Quiz Modal */}
      <Modal
        isOpen={Boolean(quizTarget)}
        onClose={() => {
          setQuizTarget(null);
          setQuizResult(null);
        }}
        title={`Post-Session Quiz: ${quizTarget?.title || ''}`}
        subtitle="Pass with 60%+ to reinforce what you learned and earn +15 SkillSwap Credits."
        size="lg"
      >
        {quizLoading ? (
          <CardSkeleton count={2} />
        ) : quizResult ? (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 ${
                quizResult.passed
                  ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100'
                  : 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  {quizResult.passed ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  )}
                  <div>
                    <p className="font-display text-base font-bold">
                      {quizResult.passed ? 'Quiz Passed!' : 'Almost There!'} ({quizResult.score}/
                      {quizResult.total} • {quizResult.percentage}%)
                    </p>
                    <p className="mt-1 text-xs">{quizResult.message}</p>
                  </div>
                </div>
                {quizResult.creditsAwarded > 0 && (
                  <Badge variant="emerald">+{quizResult.creditsAwarded} cr</Badge>
                )}
              </div>
            </div>

            <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {(quizResult.breakdown || []).map((b, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-3 text-xs ${
                    b.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                      : 'border-rose-200 bg-rose-50/40 dark:border-rose-900/40 dark:bg-rose-950/20'
                  }`}
                >
                  <p className="font-semibold text-[#172033] dark:text-white">
                    Q{idx + 1}. {b.question}
                  </p>
                  <p className="mt-1 text-[#475569] dark:text-slate-300">
                    Your answer: <strong>{b.options?.[b.selectedIndex]}</strong> • Correct:{' '}
                    <strong className="text-emerald-700 dark:text-emerald-300">
                      {b.options?.[b.correctIndex]}
                    </strong>
                  </p>
                  {b.explanation && (
                    <p className="mt-1 text-[#64748B] dark:text-slate-400">{b.explanation}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              {!quizResult.passed && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuizResult(null);
                    setQuizAnswers(new Array(quizData?.quiz?.questions?.length || 0).fill(-1));
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  Retry Quiz
                </Button>
              )}
              <Button
                onClick={() => {
                  setQuizTarget(null);
                  setQuizResult(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (quizAnswers.some((a) => a < 0)) {
                toast.error('Please answer all questions before submitting.');
                return;
              }
              submitQuizMutation.mutate({ id: quizTarget._id, answers: quizAnswers });
            }}
            className="space-y-4"
          >
            <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
              {(quizData?.quiz?.questions || []).map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-xl border border-[#E5E7EB] p-4 dark:border-slate-800"
                >
                  <p className="text-sm font-semibold text-[#172033] dark:text-white">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {(q.options || []).map((opt, optIdx) => {
                      const chosen = quizAnswers[qIdx] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setQuizAnswers((prev) => {
                              const next = [...prev];
                              next[qIdx] = optIdx;
                              return next;
                            })
                          }
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            chosen
                              ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                              : 'border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                              chosen
                                ? 'border-[#4338CA] bg-[#4338CA] text-white'
                                : 'border-[#CBD5E1] dark:border-slate-600'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setQuizTarget(null);
                  setQuizResult(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" loading={submitQuizMutation.isPending}>
                Submit Quiz (+15 cr)
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
