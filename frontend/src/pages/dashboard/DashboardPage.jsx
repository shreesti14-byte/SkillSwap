import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Coins,
  Compass,
  GitPullRequest,
  Handshake,
  Layers,
  Target,
  Trophy,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
import { CardSkeleton, EmptyState, Skeleton } from '../../components/common/States';
import { LearningProgressIllustration } from '../../components/brand/Illustrations';

export const DashboardPage = () => {
  const { user, skills } = useAuth();

  const { data: receivedData } = useQuery({
    queryKey: ['requests-received'],
    queryFn: () => requestService.getReceived(),
  });
  const { data: sentData } = useQuery({
    queryKey: ['requests-sent'],
    queryFn: () => requestService.getSent(),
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
  });
  const { data: recommendedData, isLoading: recLoading } = useQuery({
    queryKey: ['recommended-mentors'],
    queryFn: () => userService.getRecommendedMentors(3),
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

  const goals = goalsData?.goals || [];
  const recommendedMentors = recommendedData?.mentors || [];
  const recentNotifications = (notifData?.notifications || []).slice(0, 4);

  const completion = user?.profileCompletion ?? 60;

  const progressChartData = goals.slice(0, 5).map((g) => ({
    name: g.title.length > 16 ? `${g.title.slice(0, 16)}…` : g.title,
    progress: g.progress || 0,
  }));

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Profile Completion */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="flex flex-col justify-between p-6 lg:col-span-2">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <Badge variant="indigo" className="mb-2">
                {MODE_LABELS[user?.mode] || 'Member'} Mode
              </Badge>
              <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                Welcome back, {user?.fullName?.split(' ')[0]}
              </h1>
              <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                {user?.headline ||
                  'Track your mentorships, upcoming sessions, and personalized mentor matches.'}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link to="/mentors">
                <Button size="sm">
                  <Compass className="h-4 w-4" />
                  Find Mentors
                </Button>
              </Link>
              <Link to="/my-skills">
                <Button variant="outline" size="sm">
                  Manage Skills
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-xs text-[#64748B] dark:text-slate-400">Active Mentorships</p>
              <p className="mt-0.5 text-xl font-bold text-[#172033] tabular-nums dark:text-white">
                {activeMentorships.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-3 dark:border-indigo-900 dark:bg-indigo-950/40">
              <p className="text-xs text-[#4338CA] dark:text-indigo-300">Incoming Pending</p>
              <p className="mt-0.5 text-xl font-bold text-[#4338CA] tabular-nums dark:text-indigo-200">
                {pendingIncoming.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-xs text-[#64748B] dark:text-slate-400">Upcoming Sessions</p>
              <p className="mt-0.5 text-xl font-bold text-[#172033] tabular-nums dark:text-white">
                {upcomingSessions.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <p className="text-xs text-[#15803D] dark:text-emerald-300">Learning Goals</p>
              <p className="mt-0.5 text-xl font-bold text-[#15803D] tabular-nums dark:text-emerald-200">
                {goals.length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#172033] dark:text-white">
                Profile Completion
              </h2>
              <span className="text-sm font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
                {completion}%
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#4338CA] transition-all duration-500"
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
            <Link to="/resources">
              <Button size="sm">
                <Coins className="h-3.5 w-3.5" />
                Earn More Credits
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
              No teaching skills added yet. Teaching is optional—add skills anytime if you want to
              mentor.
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
      </div>

      {/* Upcoming Sessions & Learning Progress */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Calendar className="h-4.5 w-4.5 text-[#4338CA]" />
              Upcoming Sessions
            </h2>
            <Link to="/sessions" className="text-xs font-medium text-[#4338CA] hover:underline">
              View all
            </Link>
          </div>
          {upcomingSessions.length === 0 ? (
            <EmptyState
              illustration="calendar"
              title="No upcoming sessions"
              description="Schedule a session inside any active mentorship."
              action={
                <Link to="/sessions">
                  <Button variant="outline" size="sm">
                    Go to Sessions
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((session) => {
                const partner =
                  session.mentor?._id === user?._id ? session.learner : session.mentor;
                return (
                  <div
                    key={session._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                        {session.title}
                      </p>
                      <p className="text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                        With {partner?.fullName} • {formatDateTime(session.scheduledDate)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_COLORS[session.status]
                      }`}
                    >
                      {session.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Target className="h-4.5 w-4.5 text-[#15803D]" />
              Learning Progress
            </h2>
            <Link to="/mentorships" className="text-xs font-medium text-[#4338CA] hover:underline">
              Track goals
            </Link>
          </div>
          {goals.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F8F9FC] px-5 py-8 text-center dark:border-slate-700 dark:bg-slate-800/30">
              <LearningProgressIllustration className="mb-3" />
              <h3 className="text-sm font-semibold text-[#172033] dark:text-white">
                No learning goals yet
              </h3>
              <p className="mt-1 max-w-xs text-xs text-[#64748B] dark:text-slate-400">
                Create milestones inside My Mentorships to visualize your learning progress.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progressChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <Tooltip formatter={(val) => `${val}%`} />
                    <Bar dataKey="progress" fill="#4338CA" radius={[0, 6, 6, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {goals.slice(0, 2).map((goal) => (
                  <div key={goal._id} className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-[#172033] dark:text-slate-300">
                      {goal.title}
                    </span>
                    <span className="font-semibold text-[#4338CA] tabular-nums dark:text-indigo-400">
                      {goal.progress}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Incoming & Outgoing Requests + Recent Notifications */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <GitPullRequest className="h-4.5 w-4.5 text-[#4338CA]" />
              Mentorship Requests
            </h2>
            <Link to="/requests" className="text-xs font-medium text-[#4338CA] hover:underline">
              Manage all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Incoming ({incomingRequests.length})
              </p>
              {incomingRequests.length === 0 ? (
                <p className="text-xs text-[#64748B]">No incoming requests yet.</p>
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

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Outgoing ({outgoingRequests.length})
              </p>
              {outgoingRequests.length === 0 ? (
                <p className="text-xs text-[#64748B]">No outgoing requests yet.</p>
              ) : (
                <div className="space-y-2">
                  {outgoingRequests.slice(0, 3).map((req) => (
                    <Link
                      key={req._id}
                      to="/requests"
                      className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-2.5 transition-colors hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-800/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#172033] dark:text-white">
                          {req.receiver?.fullName}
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

      {/* Recommended Mentors (Smart Rule-Based Matching) */}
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
    </div>
  );
};
