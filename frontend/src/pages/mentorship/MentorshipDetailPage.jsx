import { useState } from 'react';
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
  FolderOpen,
  Plus,
  Star,
  Target,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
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

export const MentorshipDetailPage = () => {
  const { id } = useParams();
  const { user, wallet, refreshAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [sessionModal, setSessionModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['mentorship', id],
    queryFn: () => mentorshipService.getById(id),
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

  if (isLoading) return <CardSkeleton count={3} />;
  if (isError || !data?.mentorship) {
    return <ErrorState description={getErrorMessage(error)} onRetry={refetch} />;
  }

  const mentorship = data.mentorship;
  const isMentor = mentorship.mentor?._id === user?._id;
  const isLearner = mentorship.learner?._id === user?._id;
  const partner = isMentor ? mentorship.learner : mentorship.mentor;
  const sessions = mentorship.sessions || [];
  const goals = mentorship.goals || [];
  const resources = mentorship.resources || [];
  const review = mentorship.review;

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
              <div className="-mt-12 rounded-full bg-white p-1 shadow-md dark:bg-slate-900">
                <Avatar src={partner?.profileImage} name={partner?.fullName} size="lg" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-bold text-[#172033] dark:text-white sm:text-2xl">
                    {mentorship.skillName} Mentorship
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

          <div className="flex flex-wrap gap-2">
            {mentorship.status === 'Active' && (
              <>
                <Button size="sm" onClick={() => setSessionModal(true)}>
                  <Calendar className="h-4 w-4" />
                  Schedule Session
                </Button>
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

      {/* Learning Goals & Milestones */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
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
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F8F9FC] px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-800/30">
            <LearningProgressIllustration className="mb-3" />
            <h3 className="text-base font-semibold text-[#172033] dark:text-white">
              No learning goals added yet
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#64748B] dark:text-slate-400">
              Create a learning goal with milestones to measure progress together.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {goals.map((goal) => (
              <div
                key={goal._id}
                className="rounded-xl border border-[#E5E7EB] p-4 dark:border-slate-800"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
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

      {/* Linked Sessions & Shared Resources */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Calendar className="h-4.5 w-4.5 text-[#4338CA]" />
              Sessions ({sessions.length})
            </h2>
            <Link to="/sessions" className="text-xs font-medium text-[#4338CA] hover:underline">
              Manage all
            </Link>
          </div>
          {sessions.length === 0 ? (
            <p className="text-sm text-[#64748B]">No sessions scheduled yet.</p>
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
                  {s.meetingLink && (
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
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <FolderOpen className="h-4.5 w-4.5 text-[#4338CA]" />
              Shared Resources ({resources.length})
            </h2>
            <Link to="/resources" className="text-xs font-medium text-[#4338CA] hover:underline">
              Share resource
            </Link>
          </div>
          {resources.length === 0 ? (
            <p className="text-sm text-[#64748B]">No resources attached to this mentorship yet.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((res) => (
                <div
                  key={res._id}
                  className="rounded-xl border border-[#E5E7EB] p-3.5 dark:border-slate-800"
                >
                  <p className="font-semibold text-[#172033] dark:text-white">{res.title}</p>
                  <p className="mt-1 text-xs text-[#64748B]">{res.description}</p>
                  {(res.url || res.fileUrl) && (
                    <a
                      href={res.url || res.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline"
                    >
                      Open Material
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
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
              <option value="30">30 minutes ({cost30} credits)</option>
              <option value="60">60 minutes ({cost60} credits)</option>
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
          {(() => {
            const cost = Number(selectedDuration) <= 30 ? cost30 : cost60;
            const bal = wallet?.balance ?? 0;
            const insufficient = isLearner && cost > bal;
            return (
              <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-3.5 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <div className="flex items-center justify-between font-semibold text-[#172033] dark:text-white">
                  <span className="flex items-center gap-1.5">
                    <Coins className="h-3.5 w-3.5 text-[#4338CA]" />
                    Credit Booking Summary
                  </span>
                  <span className="tabular-nums">{cost} credits</span>
                </div>
                {isLearner ? (
                  <p className="mt-1 text-[#64748B] tabular-nums dark:text-slate-300">
                    Available: <strong>{bal} cr</strong> • Remaining after booking:{' '}
                    <strong className={insufficient ? 'text-rose-600' : 'text-[#15803D]'}>
                      {bal - cost} cr
                    </strong>
                  </p>
                ) : (
                  <p className="mt-1 text-[#4338CA] dark:text-indigo-300">
                    Learner will confirm and escrow {cost} credits before the session.
                  </p>
                )}
              </div>
            );
          })()}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSessionModal(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createSessionMutation.isPending}
              disabled={
                isLearner &&
                (Number(selectedDuration) <= 30 ? cost30 : cost60) > (wallet?.balance ?? 0)
              }
            >
              {isLearner
                ? `Confirm & Pay ${Number(selectedDuration) <= 30 ? cost30 : cost60} cr`
                : 'Schedule Session'}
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
