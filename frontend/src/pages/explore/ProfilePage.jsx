import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Award,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  Clock,
  Flag,
  Layers,
  Send,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { engagementService, requestService, userService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, MODE_LABELS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { LevelBadge } from '../../components/common/LevelBadge';
import { Modal } from '../../components/common/Modal';
import { CardSkeleton, EmptyState, ErrorState, StarRating } from '../../components/common/States';
import { SkillDomainIcon } from '../../components/brand/SkillVisuals';

const requestSchema = z.object({
  skillId: z.string().min(1, 'Please select a skill'),
  learningObjective: z.string().min(10, 'Describe your goal (at least 10 characters)').max(500),
  message: z.string().min(10, 'Write a personal intro (at least 10 characters)').max(1000),
  preferredSchedule: z.string().max(200).optional(),
});

const reportSchema = z.object({
  reason: z.enum([
    'spam',
    'harassment',
    'inappropriate_content',
    'misleading_profile',
    'no_show',
    'other',
  ]),
  description: z.string().min(10, 'Please provide at least 10 characters of context').max(1000),
});

export const ProfilePage = () => {
  const { userId } = useParams();
  const { user: currentUser, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [requestOpen, setRequestOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['user-profile', userId],
    queryFn: () => userService.getUserById(userId),
  });

  const { data: savedData } = useQuery({
    queryKey: ['saved-mentors'],
    queryFn: engagementService.getSavedMentors,
    enabled: isAuthenticated,
  });

  const isSaved = useMemo(
    () => (savedData?.mentors || []).some((m) => m._id === userId),
    [savedData, userId]
  );

  const saveMutation = useMutation({
    mutationFn: () =>
      isSaved
        ? engagementService.removeSavedMentor(userId)
        : engagementService.saveMentor(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-mentors'] });
      toast.success(isSaved ? 'Removed from saved mentors.' : 'Mentor bookmarked!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const profile = data?.user;
  const skillsTaught = profile?.skillsTaught || [];
  const skillsWanted = profile?.skillsWanted || [];
  const reviews = profile?.reviews || [];
  const isOwnProfile = currentUser?._id === userId;
  const canRequestMentorship =
    !isOwnProfile &&
    profile &&
    ['mentor', 'both'].includes(profile.mode) &&
    skillsTaught.length > 0;

  const requestForm = useForm({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      skillId: '',
      learningObjective: '',
      message: '',
      preferredSchedule: '',
    },
  });

  const reportForm = useForm({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      reason: 'inappropriate_content',
      description: '',
    },
  });

  const sendRequestMutation = useMutation({
    mutationFn: (values) =>
      requestService.createRequest({
        receiverId: userId,
        ...values,
      }),
    onSuccess: () => {
      toast.success('Mentorship request sent!');
      queryClient.invalidateQueries({ queryKey: ['requests-sent'] });
      setRequestOpen(false);
      requestForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reportMutation = useMutation({
    mutationFn: (values) =>
      engagementService.createReport({
        reportedUserId: userId,
        ...values,
      }),
    onSuccess: () => {
      toast.success('Report submitted for admin review.');
      setReportOpen(false);
      reportForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleOpenRequest = () => {
    if (!isAuthenticated) {
      toast.info('Please log in to send a mentorship request.');
      navigate('/login');
      return;
    }
    if (skillsTaught[0]?._id) {
      requestForm.setValue('skillId', skillsTaught[0]._id);
    }
    setRequestOpen(true);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <CardSkeleton count={3} />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState description={getErrorMessage(error, 'User profile not found.')} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header Card with Subtle Photo Cover */}
      <Card className="overflow-hidden">
        <div className="relative h-28 w-full overflow-hidden bg-[#13256B] sm:h-36">
          <img
            src="/images/mentors-community.jpg"
            alt="Practitioners collaborating together"
            className="animate-hero-zoom h-full w-full object-cover object-center opacity-45"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0F1B4C]/85 via-[#1C3593]/65 to-[#3730A3]/45"
            aria-hidden="true"
          />
        </div>
        <div className="p-6 sm:p-8">
          <div className="-mt-14 mb-4 flex flex-col gap-5 md:flex-row md:items-end md:justify-between sm:-mt-16">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="rounded-full bg-white p-1.5 shadow-lg dark:bg-slate-900 w-fit">
                <Avatar src={profile.profileImage} name={profile.fullName} size="xl" />
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                    {profile.fullName}
                  </h1>
                  <Badge variant="indigo">{MODE_LABELS[profile.mode]}</Badge>
                  <LevelBadge
                    levelName={profile.levelName || profile.levelInfo?.currentLevel?.name || 'Beginner'}
                  />
                  <Badge variant="neutral" className="capitalize">
                    {profile.experienceLevel}
                  </Badge>
                </div>
                <p className="mt-1 text-base text-[#172033] dark:text-slate-300">
                  {profile.headline || profile.professionOrEducation}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#64748B] dark:text-slate-400">
                  {profile.professionOrEducation && (
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5" />
                      {profile.professionOrEducation}
                    </span>
                  )}
                  <span className="tabular-nums">{profile.yearsOfExperience || 0} yrs experience</span>
                  <StarRating rating={profile.averageRating} totalReviews={profile.totalReviews} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {isOwnProfile ? (
                <Link to="/my-profile">
                  <Button variant="outline">Edit My Profile</Button>
                </Link>
              ) : (
                <>
                  {canRequestMentorship && (
                    <Button onClick={handleOpenRequest}>
                      <Send className="h-4 w-4" />
                      Send Mentorship Request
                    </Button>
                  )}
                  {isAuthenticated && ['mentor', 'both'].includes(profile.mode) && (
                    <Button
                      variant={isSaved ? 'secondary' : 'outline'}
                      onClick={() => saveMutation.mutate()}
                      loading={saveMutation.isPending}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                      {isSaved ? 'Saved' : 'Save Mentor'}
                    </Button>
                  )}
                  {isAuthenticated && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setReportOpen(true)}
                      aria-label="Report user"
                    >
                      <Flag className="h-4 w-4 text-[#64748B]" />
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
            {profile.bio || 'No bio added yet.'}
          </p>

          {/* Stats Row */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#E5E7EB] pt-5 dark:border-slate-800 sm:grid-cols-4">
            <div className="rounded-xl bg-[#F8F9FC] p-3 dark:bg-slate-800/60">
              <p className="text-xs text-[#64748B] dark:text-slate-400">Active Mentorships</p>
              <p className="mt-0.5 text-lg font-bold text-[#172033] tabular-nums dark:text-white">
                {profile.stats?.activeMentorships ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F9FC] p-3 dark:bg-slate-800/60">
              <p className="text-xs text-[#64748B] dark:text-slate-400">Completed Mentorships</p>
              <p className="mt-0.5 text-lg font-bold text-[#172033] tabular-nums dark:text-white">
                {profile.stats?.completedMentorships ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F9FC] p-3 dark:bg-slate-800/60">
              <p className="text-xs text-[#64748B] dark:text-slate-400">Average Rating</p>
              <p className="mt-0.5 text-lg font-bold text-[#172033] tabular-nums dark:text-white">
                {profile.averageRating ? `${profile.averageRating.toFixed(1)} / 5` : 'New'}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F9FC] p-3 dark:bg-slate-800/60">
              <p className="text-xs text-[#64748B] dark:text-slate-400">Reviews</p>
              <p className="mt-0.5 text-lg font-bold text-[#172033] tabular-nums dark:text-white">
                {profile.stats?.totalReviews ?? 0}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Skills Offered & Wanted */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
            <Layers className="h-4.5 w-4.5 text-[#4338CA]" />
            Skills Offered ({skillsTaught.length})
          </h2>
          {skillsTaught.length === 0 ? (
            <p className="text-sm text-[#64748B]">Not currently offering skills to teach.</p>
          ) : (
            <div className="space-y-3">
              {skillsTaught.map((skill) => (
                <div
                  key={skill._id}
                  className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] p-3.5 dark:border-slate-800"
                >
                  <SkillDomainIcon
                    categoryName={skill.category?.name}
                    skillName={skill.name}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/skills/${skill.slug}`}
                        className="font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                      >
                        {skill.name}
                      </Link>
                      <Badge variant="indigo" className="capitalize tabular-nums">
                        {skill.proficiencyLevel} • {skill.yearsOfExperience}y
                      </Badge>
                    </div>
                    {skill.description && (
                      <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                        {skill.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
            <BookOpen className="h-4.5 w-4.5 text-[#4338CA]" />
            Skills Wanted ({skillsWanted.length})
          </h2>
          {skillsWanted.length === 0 ? (
            <p className="text-sm text-[#64748B]">No learning skills listed yet.</p>
          ) : (
            <div className="space-y-3">
              {skillsWanted.map((skill) => (
                <div
                  key={skill._id}
                  className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] p-3.5 dark:border-slate-800"
                >
                  <SkillDomainIcon
                    categoryName={skill.category?.name}
                    skillName={skill.name}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/skills/${skill.slug}`}
                        className="font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                      >
                        {skill.name}
                      </Link>
                      <Badge variant="neutral" className="capitalize">
                        {skill.proficiencyLevel}
                      </Badge>
                    </div>
                    {skill.description && (
                      <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                        {skill.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Availability & Interests */}
      <Card className="p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Calendar className="h-4.5 w-4.5 text-[#4338CA]" />
              Weekly Availability
            </h2>
            <div className="flex flex-wrap gap-2">
              {(profile.availability?.days || []).length > 0 ? (
                profile.availability.days.map((d) => (
                  <Badge key={d} variant="indigo">
                    {d}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-[#64748B]">No days specified</span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(profile.availability?.timeSlots || []).map((slot) => (
                <Badge key={slot} variant="neutral">
                  <Clock className="h-3 w-3" />
                  {slot}
                </Badge>
              ))}
            </div>
            {profile.availability?.notes && (
              <p className="mt-3 text-xs text-[#64748B] dark:text-slate-400">
                Note: {profile.availability.notes}
              </p>
            )}
          </div>

          <div>
            <h2 className="mb-3 font-display text-base font-semibold text-[#172033] dark:text-white">
              Interests &amp; Topics
            </h2>
            <div className="flex flex-wrap gap-2">
              {(profile.interests || []).length > 0 ? (
                profile.interests.map((interest) => (
                  <Badge key={interest} variant="neutral">
                    {interest}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-[#64748B]">No interests listed</span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Unlocked Badges */}
      {(profile.unlockedAchievements || []).length > 0 && (
        <Card className="p-6">
          <h2 className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
            <Award className="h-4.5 w-4.5 text-[#D97706]" />
            Earned Achievement Badges ({profile.unlockedAchievements.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {profile.unlockedAchievements.map((ach) => (
              <Badge key={ach._id} variant="amber" className="px-3 py-1">
                {ach.name}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {/* Genuine Reviews */}
      <Card className="p-6">
        <h2 className="mb-4 font-display text-base font-semibold text-[#172033] dark:text-white">
          Verified Mentorship Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <EmptyState
            illustration="default"
            title="No reviews yet"
            description="Reviews appear here once learners complete a mentorship with this member."
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div
                key={review._id}
                className="rounded-xl border border-[#E5E7EB] p-4 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      src={review.learner?.profileImage}
                      name={review.learner?.fullName}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#172033] dark:text-white">
                        {review.learner?.fullName}
                      </p>
                      <p className="text-xs text-[#64748B]">{formatDate(review.createdAt)}</p>
                    </div>
                  </div>
                  <StarRating rating={review.rating} />
                </div>
                <p className="mt-3 text-sm text-[#64748B] dark:text-slate-300">{review.comment}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Send Mentorship Request Modal */}
      <Modal
        isOpen={requestOpen}
        onClose={() => setRequestOpen(false)}
        title={`Request Mentorship from ${profile.fullName}`}
        subtitle="Share a clear learning goal so the mentor understands how to help."
      >
        <form
          onSubmit={requestForm.handleSubmit((vals) => sendRequestMutation.mutate(vals))}
          className="space-y-4"
        >
          <Select
            label="Skill you want to learn"
            required
            error={requestForm.formState.errors.skillId?.message}
            {...requestForm.register('skillId')}
          >
            {skillsTaught.map((skill) => (
              <option key={skill._id} value={skill._id}>
                {skill.name} ({skill.proficiencyLevel})
              </option>
            ))}
          </Select>

          <Textarea
            label="Learning Objective"
            rows={2}
            required
            placeholder="e.g. Build a production-ready React + Express REST app with clean architecture"
            error={requestForm.formState.errors.learningObjective?.message}
            {...requestForm.register('learningObjective')}
          />

          <Textarea
            label="Personal Message"
            rows={3}
            required
            placeholder="Introduce yourself, your current level, and why you'd like to learn with this mentor..."
            error={requestForm.formState.errors.message?.message}
            {...requestForm.register('message')}
          />

          <Input
            label="Preferred Schedule (optional)"
            placeholder="e.g. Wednesday or Saturday evenings"
            {...requestForm.register('preferredSchedule')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRequestOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={sendRequestMutation.isPending}>
              <Send className="h-4 w-4" />
              Send Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report User Modal */}
      <Modal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`Report ${profile.fullName}`}
        subtitle="Submitted reports are reviewed by platform administrators."
      >
        <form
          onSubmit={reportForm.handleSubmit((vals) => reportMutation.mutate(vals))}
          className="space-y-4"
        >
          <Select
            label="Reason"
            required
            error={reportForm.formState.errors.reason?.message}
            {...reportForm.register('reason')}
          >
            <option value="inappropriate_content">Inappropriate Content</option>
            <option value="spam">Spam or Solicitation</option>
            <option value="harassment">Harassment</option>
            <option value="misleading_profile">Misleading Profile</option>
            <option value="no_show">Repeated Session No-Show</option>
            <option value="other">Other</option>
          </Select>

          <Textarea
            label="Details"
            rows={3}
            required
            placeholder="Describe what happened..."
            error={reportForm.formState.errors.description?.message}
            {...reportForm.register('description')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={reportMutation.isPending}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
