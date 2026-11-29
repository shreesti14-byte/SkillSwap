import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Calendar,
  Check,
  Clock,
  Coins,
  ExternalLink,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  mentorshipService,
  rewardsService,
  sessionService,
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
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const createSessionSchema = z.object({
  mentorshipId: z.string().min(1, 'Select an active mentorship'),
  title: z.string().min(3, 'Title is required').max(140),
  scheduledDate: z.string().min(1, 'Date and time required'),
  durationMinutes: z.coerce.number().min(15).max(240),
  meetingLink: z.string().max(500).optional(),
  agenda: z.string().max(1000).optional(),
});

const rescheduleSchema = z.object({
  scheduledDate: z.string().min(1, 'New date and time required'),
  meetingLink: z.string().max(500).optional(),
  agenda: z.string().max(1000).optional(),
});

const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5, 'Feedback must be at least 5 characters').max(800),
});

export const SessionsPage = () => {
  const { user, wallet, refreshAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('upcoming');
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmBookingTarget, setConfirmBookingTarget] = useState(null);
  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => sessionService.getAll(),
  });

  const { data: mentorshipsData } = useQuery({
    queryKey: ['mentorships', 'Active'],
    queryFn: () => mentorshipService.getAll({ status: 'Active' }),
  });

  const { data: rewardsData } = useQuery({
    queryKey: ['rewards-overview'],
    queryFn: rewardsService.getOverview,
  });

  const activeMentorships = mentorshipsData?.mentorships || [];
  const spendingRules = rewardsData?.spendingRules || [];
  const cost30 =
    spendingRules.find((r) => r.activity === 'BOOK_30_MIN_SESSION')?.creditAmount ?? 20;
  const cost60 =
    spendingRules.find((r) => r.activity === 'BOOK_60_MIN_SESSION')?.creditAmount ?? 40;

  const invalidate = async () => {
    await refreshAuth();
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
    queryClient.invalidateQueries({ queryKey: ['mentorships'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
    queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['my-achievements'] });
  };

  const createForm = useForm({
    resolver: zodResolver(createSessionSchema),
    defaultValues: {
      mentorshipId: '',
      title: '',
      scheduledDate: '',
      durationMinutes: 60,
      meetingLink: '',
      agenda: '',
    },
  });

  const selectedMentorshipId = createForm.watch('mentorshipId');
  const selectedDuration = createForm.watch('durationMinutes');
  const selectedMentorship = activeMentorships.find((m) => m._id === selectedMentorshipId);
  const isBookingAsLearner = selectedMentorship?.learner?._id === user?._id;
  const estimatedCost = Number(selectedDuration) <= 30 ? cost30 : cost60;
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

  const createMutation = useMutation({
    mutationFn: (vals) => sessionService.create(vals),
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
    mutationFn: (id) => sessionService.cancel(id),
    onSuccess: async (res) => {
      await invalidate();
      toast.info(res.message || 'Session cancelled.');
      setCancelTarget(null);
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

  const sessions = data?.sessions || [];
  const filteredSessions = useMemo(() => {
    if (tab === 'upcoming') {
      return sessions.filter((s) => ['Scheduled', 'Rescheduled'].includes(s.status));
    }
    if (tab === 'completed') {
      return sessions.filter((s) => s.status === 'Completed');
    }
    return sessions.filter((s) => s.status === 'Cancelled');
  }, [sessions, tab]);

  const openCreateModal = () => {
    if (activeMentorships[0]?._id) {
      createForm.setValue('mentorshipId', activeMentorships[0]._id);
    }
    setCreateOpen(true);
  };

  const openReschedule = (session) => {
    const dt = new Date(session.scheduledDate);
    const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    rescheduleForm.reset({
      scheduledDate: localIso,
      meetingLink: session.meetingLink || '',
      agenda: session.agenda || '',
    });
    setRescheduleTarget(session);
  };

  const getPaymentBadge = (session) => {
    if (session.paymentStatus === 'pending_confirmation') {
      return <Badge variant="amber">Confirmation Needed ({session.creditCost} cr)</Badge>;
    }
    if (session.paymentStatus === 'paid') {
      return <Badge variant="indigo">Escrowed ({session.creditCost} cr)</Badge>;
    }
    if (session.paymentStatus === 'released') {
      return <Badge variant="emerald">Credits Released ({session.creditCost} cr)</Badge>;
    }
    if (session.paymentStatus === 'refunded') {
      return <Badge variant="neutral">Refunded</Badge>;
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mentorship Sessions</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Book sessions with SkillSwap Credits ({cost30} cr / 30m, {cost60} cr / 60m). Mentors earn credits upon verified completion.
          </p>
        </div>
        <Button onClick={openCreateModal} disabled={activeMentorships.length === 0}>
          <Plus className="h-4 w-4" />
          Schedule Session
        </Button>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {[
          { id: 'upcoming', label: 'Upcoming' },
          { id: 'completed', label: 'Completed' },
          { id: 'cancelled', label: 'Cancelled' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <CardSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={`No ${tab} sessions`}
          description={
            activeMentorships.length === 0
              ? 'Accept or start a mentorship first to schedule sessions.'
              : 'Schedule a new session to collaborate with your mentor or learner.'
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const isMentor = session.mentor?._id === user?._id;
            const isLearner = session.learner?._id === user?._id;
            const partner = isMentor ? session.learner : session.mentor;
            const isEditable = ['Scheduled', 'Rescheduled'].includes(session.status);
            const needsConfirmation =
              isLearner && session.paymentStatus === 'pending_confirmation' && isEditable;
            const canSubmitFeedback =
              isLearner &&
              session.status === 'Completed' &&
              !session.learnerFeedback?.submittedAt;

            return (
              <Card key={session._id} className="p-5">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div className="flex items-start gap-3.5">
                    <Avatar src={partner?.profileImage} name={partner?.fullName} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900 dark:text-white">
                          {session.title}
                        </h2>
                        <Badge variant="indigo">
                          {session.mentorship?.skillName || 'Mentorship'}
                        </Badge>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            STATUS_COLORS[session.status]
                          }`}
                        >
                          {session.status}
                        </span>
                        {getPaymentBadge(session)}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        With{' '}
                        <Link
                          to={`/profile/${partner?._id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          {partner?.fullName}
                        </Link>{' '}
                        • <Clock className="inline h-3 w-3" /> {formatDateTime(session.scheduledDate)}{' '}
                        ({session.durationMinutes} min)
                      </p>
                      {session.agenda && (
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                          {session.agenda}
                        </p>
                      )}
                      {session.meetingLink && (
                        <a
                          href={session.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Join Meeting Link
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {session.learnerFeedback?.submittedAt && (
                        <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
                          Learner feedback submitted ({session.learnerFeedback.rating}/5 stars)
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {needsConfirmation && (
                      <Button
                        size="sm"
                        onClick={() => setConfirmBookingTarget(session)}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Confirm & Pay ({session.creditCost} cr)
                      </Button>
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

                    {isEditable && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openReschedule(session)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={session.paymentStatus === 'pending_confirmation' && session.creditCost > 0}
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
                          onClick={() => setCancelTarget(session)}
                        >
                          <X className="h-4 w-4 text-rose-500" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Schedule Session Modal with Credit Booking Breakdown */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule & Confirm Mentorship Session"
      >
        <form
          onSubmit={createForm.handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4"
        >
          <Select
            label="Active Mentorship"
            required
            error={createForm.formState.errors.mentorshipId?.message}
            {...createForm.register('mentorshipId')}
          >
            <option value="">Select mentorship...</option>
            {activeMentorships.map((m) => {
              const partner = m.mentor?._id === user?._id ? m.learner : m.mentor;
              return (
                <option key={m._id} value={m._id}>
                  {m.skillName} — {partner?.fullName} ({m.mentor?._id === user?._id ? 'Mentoring' : 'Learning'})
                </option>
              );
            })}
          </Select>

          <Input
            label="Session Title"
            required
            placeholder="e.g. Portfolio Walkthrough"
            error={createForm.formState.errors.title?.message}
            {...createForm.register('title')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Date & Time"
              type="datetime-local"
              required
              error={createForm.formState.errors.scheduledDate?.message}
              {...createForm.register('scheduledDate')}
            />
            <Select label="Duration" {...createForm.register('durationMinutes')}>
              <option value="30">30 minutes ({cost30} credits)</option>
              <option value="60">60 minutes ({cost60} credits)</option>
            </Select>
          </div>

          <Input
            label="Meeting Link"
            placeholder="https://meet.jit.si/..."
            {...createForm.register('meetingLink')}
          />

          <Textarea label="Agenda" rows={2} {...createForm.register('agenda')} />

          {/* Booking Cost Summary */}
          {selectedMentorship && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/30">
              <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                <span className="flex items-center gap-1.5">
                  <Coins className="h-4 w-4 text-indigo-600" />
                  Booking Cost Breakdown
                </span>
                <span>{selectedMentorship.skillName}</span>
              </div>
              <div className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
                <div className="flex justify-between">
                  <span>Mentor:</span>
                  <span className="font-medium">{selectedMentorship.mentor?.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Session Duration & Cost:</span>
                  <span className="font-semibold">
                    {selectedDuration} min ({estimatedCost} credits)
                  </span>
                </div>
                {isBookingAsLearner ? (
                  <>
                    <div className="flex justify-between">
                      <span>Your Available Balance:</span>
                      <span className="font-semibold">{currentBalance} credits</span>
                    </div>
                    <div className="flex justify-between border-t border-indigo-200/70 pt-1 font-bold dark:border-indigo-800">
                      <span>Remaining After Booking:</span>
                      <span className={insufficientBalance ? 'text-rose-600' : 'text-emerald-600'}>
                        {remainingBalance} credits
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="pt-1 text-indigo-700 dark:text-indigo-300">
                    The learner will confirm this booking and escrow {estimatedCost} credits before the session. You receive +{estimatedCost} credits upon completion.
                  </p>
                )}
              </div>
              {insufficientBalance && (
                <p className="mt-2 font-semibold text-rose-600">
                  Insufficient credits. Earn more by sharing resources, completing your profile, or mentoring!
                </p>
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
              disabled={insufficientBalance}
            >
              {isBookingAsLearner ? `Confirm & Pay ${estimatedCost} Credits` : 'Schedule Session'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Learner Booking Confirmation Modal */}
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

      {/* Session Feedback Modal (+5 Credits) */}
      <Modal
        isOpen={Boolean(feedbackTarget)}
        onClose={() => setFeedbackTarget(null)}
        title={`Session Feedback (+5 Credits)`}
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
              Submit & Earn +5 Credits
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule: ${rescheduleTarget?.title}`}
      >
        <form
          onSubmit={rescheduleForm.handleSubmit((vals) =>
            updateMutation.mutate({
              id: rescheduleTarget._id,
              payload: { ...vals, status: 'Rescheduled' },
            })
          )}
          className="space-y-4"
        >
          <Input
            label="New Date & Time"
            type="datetime-local"
            required
            error={rescheduleForm.formState.errors.scheduledDate?.message}
            {...rescheduleForm.register('scheduledDate')}
          />
          <Input label="Meeting Link" {...rescheduleForm.register('meetingLink')} />
          <Textarea label="Agenda" rows={3} {...rescheduleForm.register('agenda')} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={updateMutation.isPending}>
              Save Reschedule
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelMutation.mutate(cancelTarget._id)}
        loading={cancelMutation.isPending}
        title="Cancel this session?"
        description={`Cancel "${cancelTarget?.title}"? Refund policy: 100% credit refund if cancelled by mentor or with 24+ hours notice; 50% refund if learner cancels within 24 hours.`}
        confirmLabel="Cancel Session"
      />
    </div>
  );
};
