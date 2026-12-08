import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Calendar,
  Handshake,
  Layers,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

const MENTOR_TABS = [
  { id: 'activity', label: 'Teaching Trend', icon: TrendingUp },
  { id: 'skills', label: 'By Skill', icon: BarChart3 },
  { id: 'pipeline', label: 'Pipeline Split', icon: Layers },
];

const formatShortWeekLabel = (date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const MentorChartTooltip = ({ active, payload, label, mode }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95">
      <p className="font-semibold text-[#172033] dark:text-white">
        {row?.fullName || label}
      </p>
      {mode === 'activity' && row && (
        <div className="mt-1 space-y-0.5 text-[#64748B] dark:text-slate-300">
          <p className="flex items-center justify-between gap-4">
            <span>Sessions taught:</span>
            <span className="font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
              {row.sessions}
            </span>
          </p>
          <p className="flex items-center justify-between gap-4">
            <span>Hours mentored:</span>
            <span className="font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
              {row.hours}h
            </span>
          </p>
        </div>
      )}
      {mode === 'skills' && row && (
        <div className="mt-1 space-y-0.5 text-[#64748B] dark:text-slate-300">
          <p className="flex items-center justify-between gap-4">
            <span>Sessions:</span>
            <span className="font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
              {row.sessions}
            </span>
          </p>
          <p className="flex items-center justify-between gap-4">
            <span>Mentorships:</span>
            <span className="font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
              {row.mentorships}
            </span>
          </p>
        </div>
      )}
    </div>
  );
};

export const MentoringImpactCard = ({
  userId,
  averageRating = 0,
  totalReviews = 0,
  mentorships = [],
  sessions = [],
  teachSkills = [],
  incomingRequests = [],
}) => {
  const [activeTab, setActiveTab] = useState('activity');

  const analytics = useMemo(() => {
    const mentorMentorships = mentorships.filter(
      (m) => String(m.mentor?._id || m.mentor) === String(userId)
    );
    const activeLearners = mentorMentorships.filter((m) => m.status === 'Active');
    const completedMentorships = mentorMentorships.filter((m) => m.status === 'Completed');

    const mentorSessions = sessions.filter(
      (s) => String(s.mentor?._id || s.mentor) === String(userId)
    );
    const completedSessions = mentorSessions.filter((s) => s.status === 'Completed');
    const scheduledSessions = mentorSessions.filter((s) =>
      ['Scheduled', 'Rescheduled'].includes(s.status)
    );
    const pendingRequests = incomingRequests.filter((r) => r.status === 'Pending');

    const totalMinutes = completedSessions.reduce(
      (sum, s) => sum + (s.durationMinutes || 0),
      0
    );
    const teachingHours = (totalMinutes / 60).toFixed(1).replace(/\.0$/, '');

    // 6-week teaching trend
    const now = new Date();
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    );
    const msPerDay = 86400000;
    const trendData = Array.from({ length: 6 }, (_, index) => {
      const weeksAgo = 5 - index;
      const bucketEnd = new Date(endOfToday.getTime() - weeksAgo * 7 * msPerDay);
      const bucketStart = new Date(bucketEnd.getTime() - 7 * msPerDay + 1);

      const weekSessions = completedSessions.filter((s) => {
        const stamp = new Date(s.scheduledDate || s.updatedAt || s.createdAt);
        return stamp >= bucketStart && stamp <= bucketEnd;
      });
      const weekMins = weekSessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

      return {
        week: index === 5 ? 'This wk' : formatShortWeekLabel(bucketEnd),
        sessions: weekSessions.length,
        hours: Number((weekMins / 60).toFixed(1)),
      };
    });

    // Breakdown by taught skill
    const skillMap = new Map();
    teachSkills.forEach((s) => {
      skillMap.set(s.name.toLowerCase(), {
        fullName: s.name,
        mentorships: 0,
        sessions: 0,
      });
    });

    const mentorshipSkillLookup = new Map();
    mentorMentorships.forEach((m) => {
      const skillName = (m.skillName || '').trim();
      if (!skillName) return;
      const key = skillName.toLowerCase();
      mentorshipSkillLookup.set(String(m._id), key);
      if (!skillMap.has(key)) {
        skillMap.set(key, { fullName: skillName, mentorships: 0, sessions: 0 });
      }
      skillMap.get(key).mentorships += 1;
    });

    mentorSessions.forEach((s) => {
      if (s.status === 'Cancelled') return;
      const mId = String(s.mentorship?._id || s.mentorship || '');
      const key = mentorshipSkillLookup.get(mId);
      if (key && skillMap.has(key)) {
        skillMap.get(key).sessions += 1;
      }
    });

    const skillBreakdownData = Array.from(skillMap.values())
      .slice(0, 6)
      .map((entry) => ({
        name: entry.fullName.length > 13 ? `${entry.fullName.slice(0, 13)}…` : entry.fullName,
        fullName: entry.fullName,
        sessions: entry.sessions,
        mentorships: entry.mentorships,
      }));

    const pipelineTotal =
      completedSessions.length + scheduledSessions.length + pendingRequests.length;
    const pipelinePieData =
      pipelineTotal > 0
        ? [
            { name: 'Completed Sessions', value: completedSessions.length, color: '#15803D' },
            { name: 'Upcoming Sessions', value: scheduledSessions.length, color: '#4338CA' },
            { name: 'Pending Requests', value: pendingRequests.length, color: '#D97706' },
          ].filter((d) => d.value > 0)
        : [{ name: 'No activity yet', value: 1, color: '#E2E8F0' }];

    return {
      activeLearners,
      completedMentorshipsCount: completedMentorships.length,
      completedSessionsCount: completedSessions.length,
      scheduledSessionsCount: scheduledSessions.length,
      pendingRequestsCount: pendingRequests.length,
      teachingHours,
      trendData,
      skillBreakdownData,
      pipelinePieData,
      pipelineTotal,
    };
  }, [userId, mentorships, sessions, teachSkills, incomingRequests]);

  return (
    <Card className="flex flex-col justify-between p-5">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Handshake className="h-4.5 w-4.5 text-[#4338CA]" />
              Mentoring Impact
            </h2>
            <Badge variant="indigo" className="tabular-nums">
              {teachSkills.length} skill{teachSkills.length === 1 ? '' : 's'} taught
            </Badge>
          </div>
          <Link
            to="/mentorships"
            className="text-xs font-medium text-[#4338CA] hover:underline dark:text-indigo-400"
          >
            View mentorships
          </Link>
        </div>

        {/* KPI Strip */}
        <div className="mb-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Sessions Taught
            </p>
            <p className="mt-0.5 font-display text-lg font-bold text-[#172033] tabular-nums dark:text-white">
              {analytics.completedSessionsCount}
            </p>
            <p className="text-[10px] text-[#64748B] tabular-nums dark:text-slate-400">
              {analytics.teachingHours}h total mentored
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Active Learners
            </p>
            <p className="mt-0.5 font-display text-lg font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
              {analytics.activeLearners.length}
            </p>
            <p className="text-[10px] text-[#64748B] tabular-nums dark:text-slate-400">
              {analytics.completedMentorshipsCount} completed
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Mentor Rating
            </p>
            <p className="mt-0.5 flex items-center gap-1 font-display text-lg font-bold text-[#D97706] tabular-nums dark:text-amber-400">
              <Star className="h-4 w-4 fill-current" />
              {totalReviews > 0 ? Number(averageRating).toFixed(1) : 'New'}
            </p>
            <p className="text-[10px] text-[#64748B] tabular-nums dark:text-slate-400">
              {totalReviews} review{totalReviews === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {/* Chart Switcher Tabs */}
        <div
          className="mb-3 inline-flex w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-1 dark:border-slate-800 dark:bg-slate-800/60"
          role="tablist"
          aria-label="Mentoring analytics views"
        >
          {MENTOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#4338CA] shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-[#64748B] hover:text-[#172033] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Chart Area */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC]/60 p-3 dark:border-slate-800 dark:bg-slate-900/40">
          {activeTab === 'activity' && (
            <div>
              <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#64748B] dark:text-slate-400">
                <span>6-week mentoring hours &amp; sessions</span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#4338CA]" />
                    Sessions
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                    Hours
                  </span>
                </div>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={analytics.trendData}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="mentoringHoursFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#15803D" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#15803D" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#CBD5E1"
                      strokeOpacity={0.45}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="week"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<MentorChartTooltip mode="activity" />} />
                    <Bar
                      dataKey="sessions"
                      fill="#4338CA"
                      radius={[4, 4, 0, 0]}
                      barSize={16}
                    />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      stroke="#15803D"
                      strokeWidth={2.5}
                      fill="url(#mentoringHoursFill)"
                      dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#15803D', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div>
              <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#64748B] dark:text-slate-400">
                <span>Mentorships &amp; sessions across your skills</span>
                <span>{analytics.skillBreakdownData.length} topics</span>
              </div>
              {analytics.skillBreakdownData.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center text-center">
                  <BarChart3 className="mb-2 h-8 w-8 text-[#4338CA]/50" />
                  <p className="text-xs font-medium text-[#64748B]">
                    Add teaching skills in My Skills to break down mentoring impact.
                  </p>
                </div>
              ) : (
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.skillBreakdownData}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#CBD5E1"
                        strokeOpacity={0.45}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<MentorChartTooltip mode="skills" />} />
                      <Bar
                        dataKey="mentorships"
                        fill="#15803D"
                        radius={[4, 4, 0, 0]}
                        barSize={18}
                      />
                      <Bar
                        dataKey="sessions"
                        fill="#4338CA"
                        radius={[4, 4, 0, 0]}
                        barSize={18}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {activeTab === 'pipeline' && (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="relative mx-auto h-44 w-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.pipelinePieData}
                      dataKey="value"
                      innerRadius={44}
                      outerRadius={66}
                      paddingAngle={analytics.pipelineTotal > 0 ? 3 : 0}
                      stroke="none"
                    >
                      {analytics.pipelinePieData.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) =>
                        analytics.pipelineTotal > 0 ? [val, name] : ['0', 'Activity']
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-lg font-bold text-[#172033] tabular-nums dark:text-white">
                    {analytics.pipelineTotal}
                  </span>
                  <span className="text-[10px] text-[#64748B]">total items</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <span className="flex items-center gap-2 text-[#172033] dark:text-slate-200">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" />
                    Completed Sessions
                  </span>
                  <span className="font-bold tabular-nums">{analytics.completedSessionsCount}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <span className="flex items-center gap-2 text-[#172033] dark:text-slate-200">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#4338CA]" />
                    Upcoming Sessions
                  </span>
                  <span className="font-bold tabular-nums">{analytics.scheduledSessionsCount}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <span className="flex items-center gap-2 text-[#172033] dark:text-slate-200">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
                    Pending Requests
                  </span>
                  <span className="font-bold tabular-nums">{analytics.pendingRequestsCount}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4">
        {analytics.activeLearners.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-[#C7D2FE] bg-[#EEF2FF]/60 p-3.5 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA] dark:text-indigo-400" />
              <div>
                <p className="text-xs font-semibold text-[#172033] dark:text-white">
                  Ready to mentor learners
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                  Accept learner requests or share study resources to earn credits and build your mentoring graph.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link to="/requests">
                <Button size="sm" variant="outline">
                  <Handshake className="h-3.5 w-3.5" />
                  Requests
                </Button>
              </Link>
              <Link to="/sessions?new=1">
                <Button size="sm">
                  <Calendar className="h-3.5 w-3.5" />
                  Add Session
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Active Learners ({analytics.activeLearners.length})
            </p>
            {analytics.activeLearners.slice(0, 2).map((m) => (
              <Link
                key={m._id}
                to={`/mentorships/${m._id}`}
                className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs transition-colors hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900/60 dark:hover:bg-slate-800/50"
              >
                <span className="truncate font-semibold text-[#172033] dark:text-white">
                  {m.learner?.fullName || 'Learner'} •{' '}
                  <span className="font-normal text-[#64748B]">{m.skillName}</span>
                </span>
                <span className="shrink-0 font-semibold text-[#4338CA] dark:text-indigo-400">
                  Open workspace →
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};
