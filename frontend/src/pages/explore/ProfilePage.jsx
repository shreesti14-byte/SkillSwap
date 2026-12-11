import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  BookOpen,
  Calendar,
  Clock,
  Compass,
  Layers,
  Lightbulb,
  Plus,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useToast } from '../../context/ToastContext';
import { engagementService, mentorshipService, rewardsService, sessionService, userService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/constants';
import { DEMO_MENTORS } from '../../data/demoMentors';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { ErrorState, Skeleton } from '../../components/common/States';
import { SkillDomainIcon } from '../../components/brand/SkillVisuals';
import { MentorHeroHeader } from '../../components/profile/MentorHeroHeader';
import { MentorExperienceTimeline } from '../../components/profile/MentorExperienceTimeline';
import { MentorAvailabilityBooking } from '../../components/profile/MentorAvailabilityBooking';
import { MentorReviewsSection } from '../../components/profile/MentorReviewsSection';
import { MentorRequestModals } from '../../components/profile/MentorRequestModals';

const NAV_ANCHORS = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills & Exchange' },
  { id: 'experience', label: 'Experience' },
  { id: 'availability', label: 'Availability' },
  { id: 'reviews', label: 'Reviews' },
];

const ProfilePageSkeleton = () => (
  <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <Skeleton className="h-72 w-full rounded-2xl" />
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-52 w-full rounded-2xl" />
      </div>
      <div className="lg:col-span-4">
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    </div>
  </div>
);

export const ProfilePage = () => {
  const { userId } = useParams();
  const { user: currentUser, wallet, skills: viewerSkills = [], isAuthenticated, isAdmin, refreshAuth } = useAuth();
  const { openChatWithUser, openingChat } = useChat();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isDemoRoute = userId === 'demo' || userId === 'demo-mentor';

  const [requestOpen, setRequestOpen] = useState(false);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [bookingSelection, setBookingSelection] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['user-profile', userId],
    queryFn: () => userService.getUserById(userId),
    enabled: !isDemoRoute,
  });

  const { data: rewardsData } = useQuery({
    queryKey: ['rewards-overview'],
    queryFn: rewardsService.getOverview,
    enabled: isAuthenticated,
  });

  const { data: savedData } = useQuery({
    queryKey: ['saved-mentors'],
    queryFn: engagementService.getSavedMentors,
    enabled: isAuthenticated && !isAdmin && !isDemoRoute,
  });

  const profile = isDemoRoute ? DEMO_MENTORS.demo : data?.user;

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
      toast.success(isSaved ? 'Removed from wishlist.' : 'Mentor saved to wishlist!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const claimSessionMutation = useMutation({
    mutationFn: (sessionId) => sessionService.claim(sessionId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['user-profile', userId] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      toast.success(res.message || 'Session booked!');
      navigate('/sessions');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const skillsTaught = profile?.skillsTaught || [];
  const skillsWanted = profile?.skillsWanted || [];
  const viewerTeachSkills = useMemo(
    () => viewerSkills.filter((s) => s.type === 'teach'),
    [viewerSkills]
  );

  const mutualMatchNames = useMemo(() => {
    const teachSet = new Set(viewerTeachSkills.map((s) => s.name.toLowerCase()));
    return new Set(
      skillsWanted
        .filter((s) => teachSet.has(s.name.toLowerCase()))
        .map((s) => s.name.toLowerCase())
    );
  }, [viewerTeachSkills, skillsWanted]);

  const isOwnProfile = Boolean(currentUser?._id && currentUser._id === userId);
  const isMentorMode = Boolean(profile && ['mentor', 'both'].includes(profile.mode));
  const isMentorOnlyViewer = currentUser?.mode === 'mentor';
  const canRequestMentorship = !isOwnProfile && !isAdmin && isMentorMode;

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    if (isAdmin) navigate('/admin');
    else if (isMentorOnlyViewer) navigate('/requests');
    else navigate('/mentors');
  };
  const activeMentorship = profile?.activeMentorship || null;
  const pendingRequest = profile?.pendingRequest || null;

  const spendingRules = rewardsData?.spendingRules || [];
  const cost30 =
    spendingRules.find((r) => r.activity === 'BOOK_30_MIN_SESSION')?.creditAmount ?? 20;
  const cost60 =
    spendingRules.find((r) => r.activity === 'BOOK_60_MIN_SESSION')?.creditAmount ?? 40;

  const directBookMutation = useMutation({
    mutationFn: (payload) => mentorshipService.bookSlot(activeMentorship._id, payload),
    onSuccess: async (res) => {
      await refreshAuth();
      queryClient.invalidateQueries({ queryKey: ['user-profile', userId] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['mentorship', activeMentorship._id] });
      toast.success(res.message || 'Session booked!');
      navigate('/sessions');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const requireAuth = (actionLabel) => {
    if (profile?.isDemo) return true;
    if (!isAuthenticated) {
      toast.info(`Please log in to ${actionLabel}.`);
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleOpenMentorshipRequest = (slotConfig = null) => {
    if (!requireAuth('send a mentorship request')) return;
    setBookingSelection(slotConfig);
    setRequestOpen(true);
  };

  const handleOpenExchangeRequest = () => {
    if (!requireAuth('send a skill exchange request')) return;
    setExchangeOpen(true);
  };

  const handleToggleSave = () => {
    if (!requireAuth('save mentors to your wishlist')) return;
    saveMutation.mutate();
  };

  const handleOpenDirectChat = () => {
    if (!requireAuth(`message ${profile?.fullName || 'this member'}`)) return;
    openChatWithUser(userId);
  };

  const handleShareProfile = async () => {
    const profileUrl = `${window.location.origin}/profile/${userId}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profileUrl);
      } else {
        const el = document.createElement('textarea');
        el.value = profileUrl;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      toast.success('Mentor profile link copied to clipboard!');
    } catch {
      toast.info(`Share link: ${profileUrl}`);
    }
  };

  if (!isDemoRoute && isLoading) {
    return <ProfilePageSkeleton />;
  }

  if (!isDemoRoute && (isError || !profile)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState
          title="Mentor profile unavailable"
          description={getErrorMessage(error, 'We could not find this mentor profile.')}
          onRetry={refetch}
        />
        <div className="mt-4 flex justify-center gap-3">
          <Link to="/mentors">
            <Button variant="outline" size="sm">
              <Compass className="h-4 w-4" />
              Browse Mentors
            </Button>
          </Link>
          <Link to="/profile/demo">
            <Button variant="secondary" size="sm">
              View Demo Mentor Preview
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        isAuthenticated ? 'space-y-6' : 'mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8'
      }
    >
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleGoBack}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#4338CA] dark:text-slate-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        {/* Smooth Section Jump Pills */}
        <nav
          aria-label="Profile sections"
          className="hidden flex-wrap items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-2 py-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900 md:flex"
        >
          {NAV_ANCHORS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:text-slate-400 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Mentor Hero Header */}
      <MentorHeroHeader
        profile={profile}
        isOwnProfile={isOwnProfile}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        isMentorMode={isMentorMode}
        canRequestMentorship={canRequestMentorship}
        activeMentorship={activeMentorship}
        pendingRequest={pendingRequest}
        isSaved={isSaved}
        savePending={saveMutation.isPending}
        onToggleSave={handleToggleSave}
        onOpenMentorshipRequest={() => handleOpenMentorshipRequest(null)}
        onOpenExchangeRequest={handleOpenExchangeRequest}
        onOpenChat={handleOpenDirectChat}
        chatPending={openingChat}
        onShareProfile={handleShareProfile}
        onOpenReport={() => setReportOpen(true)}
      />

      {/* Main 2-Column Marketplace Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left / Main Content */}
        <div className={`space-y-6 ${isMentorMode ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
          {/* About the Mentor */}
          <RevealOnScroll>
            <Card id="about" className="scroll-mt-24 p-6">
              <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[#172033] dark:text-white">
                <UserCheck className="h-5 w-5 text-[#4338CA]" />
                About {profile.fullName.split(' ')[0]}
              </h2>

              <div className="space-y-5">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Professional Biography &amp; Background
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#172033]/85 dark:text-slate-300">
                    {profile.bio ||
                      `${profile.fullName} is an active member on SkillSwap sharing practical industry knowledge and collaborating with fellow learners.`}
                  </p>
                </div>

                {profile.teachingApproach && (
                  <div className="rounded-2xl border border-[#C7D2FE]/70 bg-[#EEF2FF]/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4338CA] dark:text-indigo-300">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Teaching Approach
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#172033]/85 dark:text-slate-200">
                      {profile.teachingApproach}
                    </p>
                  </div>
                )}

                <div>
                  <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Areas of Expertise &amp; Topics
                  </h3>
                  {(profile.interests || []).length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {profile.interests.map((interest) => (
                        <Badge key={interest} variant="neutral" className="px-3 py-1">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#64748B]">No specific topics tagged yet.</p>
                  )}
                </div>
              </div>
            </Card>
          </RevealOnScroll>

          {/* Skills They Can Teach & Skills They Want to Learn */}
          <RevealOnScroll delay={40}>
            <div id="skills" className="scroll-mt-24 space-y-6">
              {/* Skills They Can Teach */}
              {['mentor', 'both'].includes(profile.mode) && (
              <Card className="p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#172033] dark:text-white">
                      <Layers className="h-5 w-5 text-[#4338CA]" />
                      Skills They Can Teach ({skillsTaught.length})
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Topics {profile.fullName.split(' ')[0]} mentors learners on with verified proficiency.
                    </p>
                  </div>
                </div>

                {skillsTaught.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    No teaching skills listed yet.
                  </p>
                ) : (
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    {skillsTaught.map((skill) => (
                      <div
                        key={skill._id}
                        className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC]/60 p-4 transition-all hover:border-[#C7D2FE] hover:bg-white hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-900"
                      >
                        <div>
                          <div className="flex items-start gap-3">
                            <SkillDomainIcon
                              categoryName={skill.category?.name}
                              skillName={skill.name}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <Link
                                to={`/skills/${skill.slug}`}
                                className="block truncate font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                              >
                                {skill.name}
                              </Link>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge variant="indigo" className="capitalize tabular-nums">
                                  {skill.proficiencyLevel}
                                </Badge>
                                {skill.yearsOfExperience > 0 && (
                                  <span className="text-[11px] text-[#64748B] tabular-nums">
                                    {skill.yearsOfExperience}y exp
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {skill.description && (
                            <p className="mt-2.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                              {skill.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              )}

              {/* Skills They Want to Learn (Skill Exchange Opportunities) */}
              {['learner', 'both'].includes(profile.mode) && (
              <Card className="p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#172033] dark:text-white">
                      <BookOpen className="h-5 w-5 text-[#15803D]" />
                      Skills They Want to Learn ({skillsWanted.length})
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Teach any of these skills to unlock a mutual Skill Exchange partnership.
                    </p>
                  </div>
                  {canRequestMentorship && skillsWanted.length > 0 && (
                    <Button size="sm" variant="secondary" onClick={handleOpenExchangeRequest}>
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      Propose Skill Swap
                    </Button>
                  )}
                </div>

                {skillsWanted.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    {profile.fullName.split(' ')[0]} hasn&apos;t listed learning goals yet—you can still propose a custom skill exchange!
                  </p>
                ) : (
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    {skillsWanted.map((skill) => {
                      const isMutual = mutualMatchNames.has(skill.name.toLowerCase());
                      return (
                        <div
                          key={skill._id}
                          className={`rounded-2xl border p-4 transition-colors ${
                            isMutual
                              ? 'border-[#86EFAC] bg-[#F0FDF4]/80 dark:border-emerald-800/70 dark:bg-emerald-950/30'
                              : 'border-[#E5E7EB] bg-[#F8F9FC]/60 dark:border-slate-800 dark:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <SkillDomainIcon
                              categoryName={skill.category?.name}
                              skillName={skill.name}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <Link
                                  to={`/skills/${skill.slug}`}
                                  className="truncate font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                                >
                                  {skill.name}
                                </Link>
                                {isMutual && (
                                  <Badge variant="emerald" className="gap-1">
                                    <Sparkles className="h-3 w-3" />
                                    Mutual Match
                                  </Badge>
                                )}
                              </div>
                              <Badge variant="neutral" className="mt-1 capitalize">
                                Target: {skill.proficiencyLevel}
                              </Badge>
                            </div>
                          </div>
                          {skill.description && (
                            <p className="mt-2.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                              {skill.description}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
              )}
            </div>
          </RevealOnScroll>

          {/* Professional Experience, Education & Mentorship Info */}
          <RevealOnScroll delay={60}>
            <MentorExperienceTimeline profile={profile} />
          </RevealOnScroll>

          {/* Earned Achievement Badges */}
          {(profile.unlockedAchievements || []).length > 0 && (
            <RevealOnScroll delay={80}>
              <Card className="p-6">
                <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-[#172033] dark:text-white">
                  <Award className="h-4.5 w-4.5 text-[#D97706]" />
                  Earned Achievement Badges ({profile.unlockedAchievements.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {profile.unlockedAchievements.map((ach) => (
                    <Badge key={ach._id} variant="amber" className="px-3 py-1">
                      <Award className="h-3 w-3" />
                      {ach.name}
                    </Badge>
                  ))}
                </div>
              </Card>
            </RevealOnScroll>
          )}

          {/* Reviews & Ratings */}
          {(isMentorMode || (profile.reviews || []).length > 0) && (
            <RevealOnScroll delay={100}>
              <MentorReviewsSection profile={profile} userId={userId} />
            </RevealOnScroll>
          )}
        </div>

        {/* Right Sticky Booking & Exchange Sidebar */}
        {isMentorMode && (
          <aside className="lg:col-span-4">
            <div className="space-y-5 lg:sticky lg:top-24">
              <MentorAvailabilityBooking
                profile={profile}
                isOwnProfile={isOwnProfile}
                canRequestMentorship={canRequestMentorship}
                activeMentorship={activeMentorship}
                pendingRequest={pendingRequest}
                creditBalance={wallet?.balance ?? 0}
                cost30={cost30}
                cost60={cost60}
                bookingLoading={directBookMutation.isPending}
                onDirectBookSlot={(slotConfig) => directBookMutation.mutate(slotConfig)}
                onBookSlot={(slotConfig) => handleOpenMentorshipRequest(slotConfig)}
              />

              {/* Own Mentor Session Management Quick Card */}
              {isOwnProfile && (
                <Card className="border-[#C7D2FE]/80 bg-gradient-to-br from-[#EEF2FF]/70 to-white p-5 dark:border-indigo-900/60 dark:from-indigo-950/40 dark:to-slate-900">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4338CA] text-white">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#172033] dark:text-white">
                        Mentor Session Manager
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                        Add open session slots, invite learners, or reschedule and cancel upcoming
                        calls.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link to="/sessions?new=1">
                      <Button size="sm" className="w-full">
                        <Plus className="h-3.5 w-3.5" />
                        Add / Schedule Session
                      </Button>
                    </Link>
                    <Link to="/sessions">
                      <Button variant="outline" size="sm" className="w-full">
                        Manage All Sessions
                      </Button>
                    </Link>
                  </div>
                </Card>
              )}

              {/* Public Open Session Slots Published by This Mentor */}
              {!isOwnProfile && (profile.openSessions || []).length > 0 && (
                <Card className="p-5">
                  <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#172033] dark:text-white">
                    <Calendar className="h-4 w-4 text-[#4338CA]" />
                    Upcoming Open Sessions ({profile.openSessions.length})
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {profile.openSessions.slice(0, 3).map((s) => (
                      <div
                        key={s._id}
                        className="rounded-xl border border-[#E5E7EB] p-3 text-xs dark:border-slate-800"
                      >
                        <p className="font-semibold text-[#172033] dark:text-white">{s.title}</p>
                        <p className="mt-0.5 text-[#64748B] tabular-nums dark:text-slate-400">
                          <Clock className="mr-1 inline h-3 w-3" />
                          {formatDateTime(s.scheduledDate)} ({s.durationMinutes} min •{' '}
                          {s.creditCost} cr)
                        </p>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="mt-2.5 w-full"
                          loading={claimSessionMutation.isPending}
                          onClick={() => {
                            if (!requireAuth('book this session')) return;
                            claimSessionMutation.mutate(s._id);
                          }}
                        >
                          Book Session ({s.creditCost} cr)
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* Skill Exchange Quick Card */}
              {canRequestMentorship && !activeMentorship && !pendingRequest && currentUser?.mode !== 'learner' && (
                <Card className="border-[#C7D2FE]/80 bg-gradient-to-br from-[#EEF2FF]/70 to-white p-5 dark:border-indigo-900/60 dark:from-indigo-950/40 dark:to-slate-900">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4338CA] text-white">
                      <ArrowLeftRight className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#172033] dark:text-white">
                        Skill-for-Skill Exchange
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                        {mutualMatchNames.size > 0
                          ? `Great news! You have ${mutualMatchNames.size} mutual skill match${
                              mutualMatchNames.size > 1 ? 'es' : ''
                            } with ${profile.fullName.split(' ')[0]}.`
                          : `Offer a skill you know in return for mentorship from ${profile.fullName.split(' ')[0]}.`}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-4 w-full"
                    onClick={handleOpenExchangeRequest}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Send Skill Exchange Request
                  </Button>
                </Card>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Request, Skill Exchange & Report Modals */}
      <MentorRequestModals
        profile={profile}
        userId={userId}
        viewerTeachSkills={viewerTeachSkills}
        bookingSelection={bookingSelection}
        requestOpen={requestOpen}
        onCloseRequest={() => setRequestOpen(false)}
        exchangeOpen={exchangeOpen}
        onCloseExchange={() => setExchangeOpen(false)}
        reportOpen={reportOpen}
        onCloseReport={() => setReportOpen(false)}
      />
    </div>
  );
};
