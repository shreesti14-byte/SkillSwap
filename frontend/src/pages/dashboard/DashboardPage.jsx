import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  GitPullRequest,
  GraduationCap,
  Handshake,
  Layers,
  MessageSquare,
  Star,
  Trophy,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  engagementService,
  mentorshipService,
  requestService,
  rewardsService,
  sessionService,
  userService,
  walletService,
} from '../../services/skillSwapService';
import { formatDate, formatDateTime, MODE_LABELS, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { LevelBadge } from '../../components/common/LevelBadge';
import { AnimatedCounter, RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, Skeleton, StarRating } from '../../components/common/States';
import { LearningProgressCard } from '../../components/dashboard/LearningProgressCard';
import { MentoringImpactCard } from '../../components/dashboard/MentoringImpactCard';

export const DashboardPage = () => {
  const { user, skills } = useAuth();
  const isMentorOnly = user?.mode === 'mentor';
  const isLearnerOnly = user?.mode === 'learner';
  const canScheduleSessions = user?.mode === 'mentor' || user?.mode === 'both';
  const showLearningSection = !isMentorOnly;
  const showMentoringSection = user?.mode === 'mentor' || user?.mode === 'both';

  const { data: receivedData } = useQuery({
    queryKey: ['requests-received'],
    queryFn: () => requestService.getReceived(),
    enabled: !isLearnerOnly,
  });
  const { data: sentData } = useQuery({
    queryKey: ['requests-sent'],
    queryFn: () => requestService.getSent(),
    enabled: !isMentorOnly,
  });
  const { data: mentorshipsData } = useQuery({
    queryKey: ['mentorships'],
    queryFn: () => mentorshipService.getAll(),
  });
  const { data: sessionsData } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => sessionService.getAll(),
  });
  const { data: goalsData } = useQuery({
    queryKey: ['goals'],
    queryFn: () => engagementService.getGoals(),
    enabled: showLearningSection,
  });
  const { data: recommendedData, isLoading: recLoading } = useQuery({
    queryKey: ['recommended-mentors'],
    queryFn: () => userService.getRecommendedMentors(3),
    enabled: showLearningSection,
  });
  const { data: reviewsData } = useQuery({
    queryKey: ['my-reviews'],
    queryFn: engagementService.getMyReviews,
    enabled: isMentorOnly,
  });
  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: engagementService.getNotifications,
  });
  const { data: walletData } = useQuery({
    queryKey: ['wallet'],
    queryFn: walletService.getWallet,
  });
  const { data: achievementsData } = useQuery({
    queryKey: ['my-achievements'],
    queryFn: rewardsService.getMyAchievements,
  });

  const wallet = walletData?.wallet;
  const levelInfo = wallet?.levelInfo;
  const recentTx = (walletData?.recentTransactions || []).slice(0, 4);
  const unlockedBadges = (achievementsData?.earned || []).slice(0, 4);

  const teachSkills = skills.filter((s) => s.type === 'teach');
  const learnSkills = skills.filter((s) => s.type === 'learn');

  const incomingRequests = receivedData?.requests || [];
  const pendingIncoming = incomingRequests.filter((r) => r.status === 'Pending');
  const outgoingRequests = sentData?.requests || [];
  const mentorships = mentorshipsData?.mentorships || [];
  const activeMentorships = mentorships.filter((m) => m.status === 'Active');

  const sessions = sessionsData?.sessions || [];
  const upcomingSessions = sessions
    .filter(
      (s) =>
        ['Scheduled', 'Rescheduled'].includes(s.status) &&
        new Date(s.scheduledDate).getTime() >= Date.now() - 3600000
    )
    .slice(0, 4);
  const completedMentorSessionsCount = sessions.filter(
    (s) =>
      s.status === 'Completed' &&
      String(s.mentor?._id || s.mentor) === String(user?._id)
  ).length;

  const goals = goalsData?.goals || [];
  const recommendedMentors = recommendedData?.mentors || [];
  const receivedReviews = (reviewsData?.received || []).slice(0, 3);
  const recentNotifications = (notifData?.notifications || []).slice(0, 4);

  const completion = user?.profileCompletion ?? 60;

  return (
    <div className="space-y-6">
      {/* Editorial Photo Welcome Banner + Profile Completion */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-[#13256B] p-6 text-white shadow-[0_18px_48px_rgba(19,37,107,0.18)] lg:col-span-2">
          <img
            src="/images/hero-mentorship.jpg"
            alt="Mentorship workspace"
            className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center opacity-35"
          />
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#0F1B4C]/92 via-[#172768]/84 to-[#1C3593]/70"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-100 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {MODE_LABELS[user?.mode] || 'Member'} Mode
              </span>
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Welcome back, {user?.fullName?.split(' ')[0]}
              </h1>
              <p className="mt-1.5 max-w-lg text-sm text-indigo-100/90">
                {user?.headline ||
                  (isMentorOnly
                    ? 'Track your active learners, upcoming teaching sessions, and mentoring impact.'
                    : 'Track your mentorships, upcoming sessions, and personalized mentor matches.')}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {isMentorOnly ? (
                <>
                  <Link to="/sessions?new=1">
                    <Button variant="hero" size="sm">
                      <Calendar className="h-4 w-4" />
                      Add Session
                    </Button>
                  </Link>
                  <Link to="/requests">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                    >
                      <GitPullRequest className="h-4 w-4" />
                      Requests
                    </Button>
                  </Link>
                </>
              ) : (
                <Link to="/mentors">
                  <Button variant="hero" size="sm">
                    <Compass className="h-4 w-4" />
                    Find Mentors
                  </Button>
                </Link>
              )}
              <Link to="/my-skills">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                >
                  Manage Skills
                </Button>
              </Link>
            </div>
          </div>

          <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">
              <p className="text-[11px] text-indigo-100">Active Mentorships</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-white tabular-nums">
                <AnimatedCounter value={activeMentorships.length} />
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/15 p-3 backdrop-blur-md">
              <p className="text-[11px] text-indigo-100">
                {isLearnerOnly ? 'Sent Requests' : 'Incoming Pending'}
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-white tabular-nums">
                <AnimatedCounter
                  value={isLearnerOnly ? outgoingRequests.length : pendingIncoming.length}
                />
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">
              <p className="text-[11px] text-indigo-100">Upcoming Sessions</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-white tabular-nums">
                <AnimatedCounter value={upcomingSessions.length} />
              </p>
            </div>
            <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/20 p-3 backdrop-blur-md">
              <p className="text-[11px] text-emerald-100">
                {isMentorOnly ? 'Sessions Taught' : 'Learning Goals'}
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-white tabular-nums">
                <AnimatedCounter
                  value={isMentorOnly ? completedMentorSessionsCount : goals.length}
                />
              </p>
            </div>
          </div>
        </div>

        <RevealOnScroll delay={80} className="flex">
          <Card className="flex w-full flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#172033] dark:text-white">
                  Profile Completion
                </h2>
                <span className="text-sm font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
                  <AnimatedCounter value={completion} suffix="%" />
                </span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1C3593] to-[#4338CA] transition-all duration-700"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                {completion < 100
                  ? 'Complete your bio, interests, and weekly availability to unlock stronger mentor matches.'
                  : 'Your profile is 100% complete and ready for curated matches.'}
              </p>
            </div>
            <Link to="/my-profile" className="mt-4">
              <Button variant="outline" size="sm" className="w-full">
                Update Profile
              </Button>
            </Link>
          </Card>
        </RevealOnScroll>
      </div>

      {/* Wallet, Level Progression & Quick Actions */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <Wallet className="h-3.5 w-3.5 text-[#4338CA]" />
                Available Credits
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#172033] tabular-nums dark:text-white">
                {wallet?.balance ?? 0}{' '}
                <span className="text-sm font-medium text-[#64748B]">credits</span>
              </p>
            </div>

            <div className="hidden h-10 w-px bg-[#E5E7EB] dark:bg-slate-800 sm:block" />

            <div>
              <p className="text-xs font-medium text-[#64748B]">Level &amp; Lifetime Credits</p>
              <div className="mt-1 flex items-center gap-2">
                <LevelBadge levelName={levelInfo?.currentLevel?.name || user?.levelName || 'Beginner'} />
                <span className="text-sm font-bold text-[#172033] tabular-nums dark:text-slate-200">
                  {wallet?.totalEarned ?? 0} lifetime cr
                </span>
              </div>
              {levelInfo?.nextLevel && (
                <div className="mt-2 w-56">
                  <div className="mb-1 flex justify-between text-[11px] text-[#64748B] tabular-nums">
                    <span>Next: {levelInfo.nextLevel.name}</span>
                    <span>{levelInfo.creditsToNextLevel} cr left</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#4338CA]"
                      style={{ width: `${levelInfo.progressPercent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/wallet">
              <Button size="sm" variant="outline">
                <Wallet className="h-3.5 w-3.5" />
                View Wallet
              </Button>
            </Link>
            <Link to="/rewards">
              <Button size="sm" variant="outline">
                <Award className="h-3.5 w-3.5" />
                Explore Rewards
              </Button>
            </Link>
            <Link to="/leaderboard">
              <Button size="sm" variant="outline">
                <Trophy className="h-3.5 w-3.5" />
                Leaderboard
              </Button>
            </Link>
            <Link to={isMentorOnly ? '/resources' : '/practice'}>
              <Button size="sm">
                <Coins className="h-3.5 w-3.5" />
                {isMentorOnly ? 'Earn More Credits' : 'Practice & Earn Credits'}
              </Button>
            </Link>
          </div>
        </div>

        {(recentTx.length > 0 || unlockedBadges.length > 0) && (
          <div className="mt-5 grid gap-4 border-t border-[#E5E7EB] pt-4 dark:border-slate-800 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Recent Credit Activity
              </p>
              {recentTx.length === 0 ? (
                <p className="text-xs text-[#64748B]">No credit activity yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {recentTx.map((tx) => (
                    <div
                      key={tx._id}
                      className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <span className="truncate pr-3 text-[#172033] dark:text-slate-300">
                        {tx.description}
                      </span>
                      <span
                        className={`shrink-0 font-bold tabular-nums ${
                          tx.direction === 'credit'
                            ? 'text-[#15803D] dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {tx.direction === 'credit' ? '+' : '-'}
                        {tx.amount} cr
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Recently Unlocked Badges ({achievementsData?.earned?.length ?? 0})
              </p>
              {unlockedBadges.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Complete sessions or your profile to unlock badges.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {unlockedBadges.map((b) => (
                    <Badge key={b._id} variant="amber" className="px-3 py-1">
                      <Award className="h-3 w-3" />
                      {b.name} ({formatDate(b.unlockedAt)})
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Skills Being Learned & Taught */}
      <div className="grid gap-5 md:grid-cols-2">
        {isMentorOnly ? (
          <>
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                  <Layers className="h-4.5 w-4.5 text-[#4338CA]" />
                  Skills I Teach ({teachSkills.length})
                </h2>
                <Link to="/my-skills" className="text-xs font-medium text-[#4338CA] hover:underline">
                  Edit
                </Link>
              </div>
              {teachSkills.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  Add the skills you teach so learners can discover and request mentorship from you.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {teachSkills.map((s) => (
                    <Link key={s._id} to={`/skills/${s.slug}`}>
                      <Badge variant="indigo" className="px-3 py-1">
                        {s.name} • {s.proficiencyLevel}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                  <Clock className="h-4.5 w-4.5 text-[#15803D]" />
                  Availability &amp; Reputation
                </h2>
                <Link to="/my-profile" className="text-xs font-medium text-[#4338CA] hover:underline">
                  Edit schedule
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="amber" className="px-3 py-1 tabular-nums">
                  <Star className="h-3 w-3 fill-current" />
                  {user?.totalReviews > 0
                    ? `${Number(user.averageRating || 0).toFixed(1)} (${user.totalReviews} reviews)`
                    : 'No reviews yet'}
                </Badge>
                {user?.availability?.days?.length > 0 ? (
                  user.availability.days.map((day) => (
                    <Badge key={day} variant="neutral">
                      {day.slice(0, 3)}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-[#64748B]">
                    Set your weekly days and time slots in My Profile for better learner matches.
                  </span>
                )}
              </div>
              {user?.availability?.timeSlots?.length > 0 && (
                <p className="mt-2.5 text-xs text-[#64748B] dark:text-slate-400">
                  Preferred slots: {user.availability.timeSlots.join(' • ')}
                </p>
              )}
            </Card>
          </>
        ) : (
          <>
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                  <BookOpen className="h-4.5 w-4.5 text-[#4338CA]" />
                  Skills I Am Learning ({learnSkills.length})
                </h2>
                <Link to="/my-skills" className="text-xs font-medium text-[#4338CA] hover:underline">
                  Edit
                </Link>
              </div>
              {learnSkills.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  Add skills you want to learn to get tailored mentor matches.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {learnSkills.map((s) => (
                    <Link key={s._id} to={`/skills/${s.slug}`}>
                      <Badge variant="neutral" className="px-3 py-1">
                        {s.name} • {s.proficiencyLevel}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            {user?.mode === 'both' ? (
              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                    <Layers className="h-4.5 w-4.5 text-[#4338CA]" />
                    Skills I Teach ({teachSkills.length})
                  </h2>
                  <Link to="/my-skills" className="text-xs font-medium text-[#4338CA] hover:underline">
                    Edit
                  </Link>
                </div>
                {teachSkills.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    Add the skills you teach so learners can discover and request mentorship from you.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {teachSkills.map((s) => (
                      <Link key={s._id} to={`/skills/${s.slug}`}>
                        <Badge variant="indigo" className="px-3 py-1">
                          {s.name} • {s.proficiencyLevel}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </Card>
            ) : (
              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                    <Clock className="h-4.5 w-4.5 text-[#15803D]" />
                    Learning Preferences &amp; Availability
                  </h2>
                  <Link
                    to="/my-profile"
                    className="text-xs font-medium text-[#4338CA] hover:underline"
                  >
                    Edit schedule
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {user?.availability?.days?.length > 0 ? (
                    user.availability.days.map((day) => (
                      <Badge key={day} variant="neutral">
                        {day.slice(0, 3)}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-[#64748B]">
                      Set your preferred weekly days and time slots in My Profile for better mentor
                      matches.
                    </span>
                  )}
                </div>
                {user?.availability?.timeSlots?.length > 0 && (
                  <p className="mt-2.5 text-xs text-[#64748B] dark:text-slate-400">
                    Preferred slots: {user.availability.timeSlots.join(' • ')}
                  </p>
                )}
              </Card>
            )}
          </>
        )}
      </div>

      {/* Upcoming Sessions & Role-Aware Progress Analytics */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Calendar className="h-4.5 w-4.5 text-[#4338CA]" />
              Upcoming Sessions
            </h2>
            <div className="flex items-center gap-3">
              {canScheduleSessions && (
                <Link
                  to="/sessions?new=1"
                  className="text-xs font-semibold text-[#4338CA] hover:underline"
                >
                  + Add session
                </Link>
              )}
              <Link to="/sessions" className="text-xs font-medium text-[#64748B] hover:text-[#4338CA]">
                {isLearnerOnly ? 'View history' : 'Manage all'}
              </Link>
            </div>
          </div>
          {upcomingSessions.length === 0 ? (
            <EmptyState
              illustration="calendar"
              title="No upcoming sessions"
              description={
                canScheduleSessions
                  ? 'Add a 1:1 session with a learner or publish an open session slot.'
                  : 'Sessions scheduled by your mentor will appear here. You can view your full upcoming, attended, and cancelled session history anytime.'
              }
              action={
                canScheduleSessions ? (
                  <Link to="/sessions?new=1">
                    <Button size="sm">
                      Add / Schedule Session
                    </Button>
                  </Link>
                ) : (
                  <Link to="/sessions">
                    <Button size="sm" variant="outline">
                      View Session History
                    </Button>
                  </Link>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((session) => {
                const partner =
                  session.mentor?._id === user?._id ? session.learner : session.mentor;
                return (
                  <Link
                    key={session._id}
                    to="/sessions"
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3 transition-colors hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                        {session.title}
                      </p>
                      <p className="text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                        {session.isOpenSlot && !session.learner
                          ? 'Open Session Slot'
                          : `With ${partner?.fullName || 'Member'}`}{' '}
                        • {formatDateTime(session.scheduledDate)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_COLORS[session.status]
                      }`}
                    >
                      {session.status}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        {isMentorOnly ? (
          <MentoringImpactCard
            userId={user?._id}
            averageRating={user?.averageRating}
            totalReviews={user?.totalReviews}
            mentorships={mentorships}
            sessions={sessions}
            teachSkills={teachSkills}
            incomingRequests={incomingRequests}
          />
        ) : (
          <LearningProgressCard
            goals={goals}
            sessions={sessions}
            learnSkills={learnSkills}
            mentorships={mentorships}
          />
        )}
      </div>

      {user?.mode === 'both' && showMentoringSection && (
        <MentoringImpactCard
          userId={user?._id}
          averageRating={user?.averageRating}
          totalReviews={user?.totalReviews}
          mentorships={mentorships}
          sessions={sessions}
          teachSkills={teachSkills}
          incomingRequests={incomingRequests}
        />
      )}

      {/* Practice Platform & Credit Earning Path for Learners */}
      {!isMentorOnly && (
        <Card className="border-[#C7D2FE]/80 bg-gradient-to-r from-[#EEF2FF]/70 via-white to-[#F0FDF4]/60 p-5 dark:border-indigo-900/60 dark:from-indigo-950/40 dark:via-slate-900 dark:to-emerald-950/20">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D2FE] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#4338CA] dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300">
                <GraduationCap className="h-3.5 w-3.5" />
                Learner Practice Platform
              </div>
              <h2 className="font-display text-lg font-bold text-[#172033] dark:text-white">
                Practice Skills, Complete Assignments &amp; Earn Credits
              </h2>
              <p className="max-w-2xl text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                Earn credits anytime by completing practice drills (+10 cr), hands-on assignments
                (+25 cr), timed certification exams (+40 cr), or post-session quizzes (+15 cr after
                completed sessions).
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link to="/practice">
                <Button size="sm">
                  <GraduationCap className="h-4 w-4" />
                  Open Practice Platform
                </Button>
              </Link>
              <Link to="/sessions">
                <Button size="sm" variant="outline">
                  Post-Session Quizzes
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Active Mentor-Mentee Workspaces (Interaction & Missed Session Resources) */}
      {activeMentorships.length > 0 && (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                <MessageSquare className="h-4.5 w-4.5 text-[#4338CA]" />
                {isLearnerOnly ? 'Mentor Interaction & Session Resources' : 'Active Mentorship Workspaces'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                {isLearnerOnly
                  ? 'Message your mentor directly, ask questions, and access missed-session notes or video recordings.'
                  : 'Chat with mentees, track milestones, and upload missed-session notes or video recordings.'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/messages" className="text-xs font-semibold text-[#15803D] hover:underline">
                Open Chatbox
              </Link>
              <Link to="/mentorships" className="text-xs font-medium text-[#4338CA] hover:underline">
                All workspaces
              </Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeMentorships.slice(0, 3).map((m) => {
              const isM = m.mentor?._id === user?._id;
              const partner = isM ? m.learner : m.mentor;
              return (
                <Link
                  key={m._id}
                  to={`/mentorships/${m._id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3 transition-colors hover:border-[#C7D2FE] hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar src={partner?.profileImage} name={partner?.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                        {partner?.fullName}
                      </p>
                      <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                        {m.skillName} • {isM ? 'Mentee' : 'Mentor'}
                      </p>
                    </div>
                  </div>
                  <Badge variant="indigo">Open</Badge>
                </Link>
              );
            })}
          </div>
        </Card>
      )}

      {/* Incoming & Outgoing Requests + Recent Notifications */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <GitPullRequest className="h-4.5 w-4.5 text-[#4338CA]" />
              {isLearnerOnly ? 'My Mentorship Requests' : 'Mentorship Requests'}
            </h2>
            <Link to="/requests" className="text-xs font-medium text-[#4338CA] hover:underline">
              {isLearnerOnly ? 'View all' : 'Manage all'}
            </Link>
          </div>
          <div className={`grid gap-4 ${isMentorOnly || isLearnerOnly ? '' : 'sm:grid-cols-2'}`}>
            {!isLearnerOnly && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Incoming ({incomingRequests.length})
                </p>
                {incomingRequests.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    {isMentorOnly
                      ? 'No learner requests yet. Keep your teaching skills and availability updated to attract learners.'
                      : 'No incoming requests yet.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {incomingRequests.slice(0, 3).map((req) => (
                      <Link
                        key={req._id}
                        to="/requests"
                        className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-2.5 transition-colors hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-800/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#172033] dark:text-white">
                            {req.sender?.fullName}
                          </p>
                          <p className="truncate text-[11px] text-[#64748B]">{req.skillName}</p>
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            STATUS_COLORS[req.status]
                          }`}
                        >
                          {req.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!isMentorOnly && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  {isLearnerOnly ? `Sent Requests (${outgoingRequests.length})` : `Outgoing (${outgoingRequests.length})`}
                </p>
                {outgoingRequests.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    {isLearnerOnly
                      ? 'Explore mentors and send a mentorship request to get accepted as a mentee.'
                      : 'No outgoing requests yet.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {outgoingRequests.slice(0, 3).map((req) => (
                      <Link
                        key={req._id}
                        to={req.status === 'Accepted' && req.mentorshipId ? `/mentorships/${req.mentorshipId}` : '/requests'}
                        className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-2.5 transition-colors hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-800/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#172033] dark:text-white">
                            {req.receiver?.fullName}
                          </p>
                          <p className="truncate text-[11px] text-[#64748B]">
                            {req.skillName}
                            {req.status === 'Accepted' && req.responseMessage
                              ? ` • "${req.responseMessage}"`
                              : ''}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            STATUS_COLORS[req.status]
                          }`}
                        >
                          {req.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Bell className="h-4.5 w-4.5 text-[#4338CA]" />
              Recent Notifications
            </h2>
            <Link to="/notifications" className="text-xs font-medium text-[#4338CA] hover:underline">
              View all
            </Link>
          </div>
          {recentNotifications.length === 0 ? (
            <p className="text-xs text-[#64748B]">All caught up.</p>
          ) : (
            <div className="space-y-2.5">
              {recentNotifications.map((n) => (
                <Link
                  key={n._id}
                  to={n.link || '/notifications'}
                  className={`block rounded-xl border p-2.5 text-xs transition-colors ${
                    n.isRead
                      ? 'border-[#E5E7EB] dark:border-slate-800'
                      : 'border-[#C7D2FE] bg-[#EEF2FF]/70 dark:border-indigo-900/60 dark:bg-indigo-950/30'
                  }`}
                >
                  <p className="font-semibold text-[#172033] dark:text-white">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[#64748B] dark:text-slate-400">
                    {n.message}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {isMentorOnly ? (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#172033] dark:text-white">
                <Award className="h-5 w-5 text-[#D97706]" />
                Recent Learner Reviews
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Feedback from learners you have mentored across completed sessions.
              </p>
            </div>
            <Link to="/reviews">
              <Button variant="outline" size="sm">
                View All Reviews
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          {receivedReviews.length === 0 ? (
            <Card className="p-6">
              <EmptyState
                title="No learner reviews yet"
                description="Once you complete a mentorship, learners can leave ratings and feedback that boost your profile visibility."
                action={
                  <Link to="/resources">
                    <Button size="sm" variant="outline">
                      Share a Resource to Earn Credits
                    </Button>
                  </Link>
                }
              />
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {receivedReviews.map((rev) => (
                <Card key={rev._id} className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={rev.learner?.profileImage} name={rev.learner?.fullName} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                          {rev.learner?.fullName}
                        </p>
                        <p className="truncate text-xs text-[#64748B]">
                          {rev.mentorship?.skillName || 'Mentorship'}
                        </p>
                      </div>
                    </div>
                    <StarRating rating={rev.rating} size="sm" />
                  </div>
                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                    {rev.comment}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#172033] dark:text-white">
                <Handshake className="h-5 w-5 text-[#4338CA]" />
                Recommended Mentors for You
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Matched transparently using your learning skills, proficiency level, shared interests,
                and availability.
              </p>
            </div>
            <Link to="/mentors">
              <Button variant="outline" size="sm">
                Explore All
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          {recLoading ? (
            <CardSkeleton count={3} />
          ) : recommendedMentors.length === 0 ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {recommendedMentors.map((mentor) => (
                <Card key={mentor._id} hover className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-3">
                      <Avatar src={mentor.profileImage} name={mentor.fullName} size="md" />
                      <div className="min-w-0">
                        <Link
                          to={`/profile/${mentor._id}`}
                          className="block truncate font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                        >
                          {mentor.fullName}
                        </Link>
                        <p className="truncate text-xs text-[#64748B]">{mentor.headline}</p>
                      </div>
                    </div>
                    <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-2.5 text-xs text-[#4338CA] dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{mentor.matchExplanation}</span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(mentor.skillsTaught || []).slice(0, 3).map((s) => (
                        <Badge key={s._id} variant="indigo">
                          {s.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Link to={`/profile/${mentor._id}`} className="mt-4 block">
                    <Button size="sm" variant="outline" className="w-full">
                      View Profile
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
