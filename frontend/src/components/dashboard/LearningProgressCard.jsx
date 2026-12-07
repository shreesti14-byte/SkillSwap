import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Layers,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useToast } from '../../context/ToastContext';
import { engagementService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Input, Select, Textarea } from '../common/FormControls';
import { Modal } from '../common/Modal';

const PROFICIENCY_BASE = {
  beginner: 25,
  intermediate: 50,
  advanced: 75,
  expert: 95,
};

const GOAL_FORM_SCHEMA = z.object({
  title: z.string().min(3, 'Goal title must be at least 3 characters').max(150),
  targetSkill: z.string().max(100).optional().default(''),
  mentorshipId: z.string().optional().default(''),
  targetDate: z.string().optional().default(''),
  description: z.string().max(600).optional().default(''),
  milestonesText: z
    .string()
    .refine(
      (val) =>
        val
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .some((l) => l.length >= 2),
      'Add at least one milestone (at least 2 characters per line)'
    ),
});

const CHART_TABS = [
  { id: 'trend', label: 'Progress Trend', icon: TrendingUp },
  { id: 'goals', label: 'Goals', icon: BarChart3 },
  { id: 'skills', label: 'Skills & Split', icon: Layers },
];

const formatShortWeekLabel = (date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const ChartTooltip = ({ active, payload, label, mode }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95">
      <p className="font-semibold text-[#172033] dark:text-white">
        {row?.fullTitle || label}
      </p>
      {mode === 'trend' && row && (
        <div className="mt-1 space-y-0.5 text-[#64748B] dark:text-slate-300">
          <p className="flex items-center justify-between gap-4">
            <span>Goal completion:</span>
            <span className="font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
              {row.progress}%
            </span>
          </p>
          <p className="flex items-center justify-between gap-4">
            <span>Milestones done:</span>
            <span className="font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
              {row.milestones}
            </span>
          </p>
          <p className="flex items-center justify-between gap-4">
            <span>Sessions completed:</span>
            <span className="font-bold text-[#D97706] tabular-nums dark:text-amber-400">
              {row.sessions}
            </span>
          </p>
        </div>
      )}
      {mode === 'goals' && row && (
        <div className="mt-1 space-y-0.5 text-[#64748B] dark:text-slate-300">
          <p>
            Skill: <span className="font-medium text-[#172033] dark:text-white">{row.skill}</span>
          </p>
          <p>
            Progress:{' '}
            <span className="font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
              {row.progress}% ({row.done}/{row.total} milestones)
            </span>
          </p>
        </div>
      )}
      {mode === 'skills' && row && (
        <div className="mt-1 space-y-0.5 text-[#64748B] dark:text-slate-300">
          <p>
            Level:{' '}
            <span className="font-medium capitalize text-[#172033] dark:text-white">
              {row.level}
            </span>
          </p>
          <p>
            Readiness:{' '}
            <span className="font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
              {row.mastery}%
            </span>
          </p>
          {row.goalCount > 0 && (
            <p className="tabular-nums">
              Goal avg: <span className="font-semibold text-[#15803D]">{row.goalAvg}%</span> ({row.goalCount} goal{row.goalCount > 1 ? 's' : ''})
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export const LearningProgressCard = ({
  goals = [],
  sessions = [],
  learnSkills = [],
  mentorships = [],
}) => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('trend');
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [expandedGoalId, setExpandedGoalId] = useState(null);

  const activeMentorships = useMemo(
    () => mentorships.filter((m) => m.status === 'Active'),
    [mentorships]
  );

  const defaultSkillName = learnSkills[0]?.name || '';

  const goalForm = useForm({
    resolver: zodResolver(GOAL_FORM_SCHEMA),
    defaultValues: {
      title: '',
      targetSkill: defaultSkillName,
      mentorshipId: '',
      targetDate: '',
      description: '',
      milestonesText: '',
    },
  });

  const invalidateProgress = () => {
    queryClient.invalidateQueries({ queryKey: ['goals'] });
    queryClient.invalidateQueries({ queryKey: ['mentorships'] });
  };

  const createGoalMutation = useMutation({
    mutationFn: (vals) => {
      const milestones = vals.milestonesText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length >= 2)
        .map((title) => ({ title, isCompleted: false }));

      return engagementService.createGoal({
        title: vals.title.trim(),
        description: vals.description?.trim() || '',
        targetSkill: vals.targetSkill?.trim() || '',
        mentorshipId: vals.mentorshipId || undefined,
        targetDate: vals.targetDate || undefined,
        milestones,
      });
    },
    onSuccess: () => {
      invalidateProgress();
      toast.success('Learning goal created!');
      setGoalModalOpen(false);
      goalForm.reset({
        title: '',
        targetSkill: learnSkills[0]?.name || '',
        mentorshipId: '',
        targetDate: '',
        description: '',
        milestonesText: '',
      });
      setActiveTab('goals');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggleMilestoneMutation = useMutation({
    mutationFn: ({ goalId, milestoneId }) =>
      engagementService.toggleMilestone(goalId, milestoneId),
    onSuccess: (res) => {
      invalidateProgress();
      toast.success(res?.message || 'Milestone updated!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteGoalMutation = useMutation({
    mutationFn: (goalId) => engagementService.deleteGoal(goalId),
    onSuccess: () => {
      invalidateProgress();
      toast.info('Learning goal deleted.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const analytics = useMemo(() => {
    const totalGoals = goals.length;
    const completedGoals = goals.filter(
      (g) => g.status === 'completed' || (g.progress ?? 0) === 100
    ).length;

    const avgProgress =
      totalGoals > 0
        ? Math.round(goals.reduce((sum, g) => sum + (g.progress || 0), 0) / totalGoals)
        : 0;

    let totalMilestones = 0;
    let completedMilestones = 0;
    goals.forEach((g) => {
      const list = g.milestones || [];
      totalMilestones += list.length;
      completedMilestones += list.filter((m) => m.isCompleted).length;
    });

    const completedSessions = sessions.filter((s) => s.status === 'Completed');
    const totalMinutes = completedSessions.reduce(
      (sum, s) => sum + (s.durationMinutes || 0),
      0
    );
    const learningHours = (totalMinutes / 60).toFixed(1).replace(/\.0$/, '');

    // Build 6 weekly buckets ending today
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

      let weekMilestones = 0;
      goals.forEach((g) => {
        (g.milestones || []).forEach((m) => {
          if (!m.isCompleted) return;
          const stamp = new Date(m.completedAt || m.updatedAt || g.updatedAt || g.createdAt);
          if (stamp >= bucketStart && stamp <= bucketEnd) {
            weekMilestones += 1;
          }
        });
      });

      const weekSessions = completedSessions.filter((s) => {
        const stamp = new Date(s.scheduledDate || s.updatedAt || s.createdAt);
        return stamp >= bucketStart && stamp <= bucketEnd;
      }).length;

      const goalsActiveByWeek = goals.filter(
        (g) => new Date(g.createdAt || endOfToday) <= bucketEnd
      );
      let cumulativeProgress = 0;
      if (goalsActiveByWeek.length > 0) {
        const sumPct = goalsActiveByWeek.reduce((acc, g) => {
          const ms = g.milestones || [];
          if (ms.length === 0) return acc + (g.progress || 0);
          const doneByWeek = ms.filter((m) => {
            if (!m.isCompleted) return false;
            const stamp = new Date(m.completedAt || m.updatedAt || g.updatedAt || g.createdAt);
            return stamp <= bucketEnd;
          }).length;
          return acc + Math.round((doneByWeek / ms.length) * 100);
        }, 0);
        cumulativeProgress = Math.round(sumPct / goalsActiveByWeek.length);
      }

      return {
        week: index === 5 ? 'This wk' : formatShortWeekLabel(bucketEnd),
        progress: index === 5 && totalGoals > 0 ? avgProgress : cumulativeProgress,
        milestones: weekMilestones,
        sessions: weekSessions,
      };
    });

    const goalsChartData = goals.slice(0, 6).map((g) => {
      const ms = g.milestones || [];
      const done = ms.filter((m) => m.isCompleted).length;
      return {
        id: g._id,
        name: g.title.length > 18 ? `${g.title.slice(0, 18)}…` : g.title,
        fullTitle: g.title,
        skill: g.targetSkill || g.mentorship?.skillName || 'Personal',
        progress: g.progress || 0,
        done,
        total: ms.length,
      };
    });

    // Skill mastery data combining learnSkills + any skill referenced in goals
    const skillMap = new Map();
    learnSkills.forEach((s) => {
      skillMap.set(s.name.toLowerCase(), {
        name: s.name,
        level: s.proficiencyLevel || 'beginner',
        baseline: PROFICIENCY_BASE[s.proficiencyLevel] ?? 25,
        goalScores: [],
      });
    });

    goals.forEach((g) => {
      const skillName = (g.targetSkill || g.mentorship?.skillName || '').trim();
      if (!skillName) return;
      const key = skillName.toLowerCase();
      if (!skillMap.has(key)) {
        skillMap.set(key, {
          name: skillName,
          level: 'goal-tracked',
          baseline: 20,
          goalScores: [],
        });
      }
      skillMap.get(key).goalScores.push(g.progress || 0);
    });

    const skillChartData = Array.from(skillMap.values())
      .slice(0, 6)
      .map((entry) => {
        const goalAvg =
          entry.goalScores.length > 0
            ? Math.round(
                entry.goalScores.reduce((a, b) => a + b, 0) / entry.goalScores.length
              )
            : 0;
        const mastery =
          entry.goalScores.length > 0
            ? Math.min(100, Math.round(entry.baseline * 0.35 + goalAvg * 0.65))
            : entry.baseline;
        return {
          name: entry.name.length > 14 ? `${entry.name.slice(0, 14)}…` : entry.name,
          fullTitle: entry.name,
          level: entry.level,
          mastery,
          goalAvg,
          goalCount: entry.goalScores.length,
        };
      });

    const milestonePieData =
      totalMilestones > 0
        ? [
            { name: 'Completed', value: completedMilestones, color: '#15803D' },
            {
              name: 'Remaining',
              value: Math.max(0, totalMilestones - completedMilestones),
              color: '#E2E8F0',
            },
          ]
        : [{ name: 'No milestones', value: 1, color: '#E2E8F0' }];

    return {
      totalGoals,
      completedGoals,
      avgProgress,
      totalMilestones,
      completedMilestones,
      completedSessionsCount: completedSessions.length,
      learningHours,
      trendData,
      goalsChartData,
      skillChartData,
      milestonePieData,
    };
  }, [goals, sessions, learnSkills]);

  const openGoalModal = () => {
    goalForm.reset({
      title: '',
      targetSkill: learnSkills[0]?.name || '',
      mentorshipId: activeMentorships[0]?._id || '',
      targetDate: '',
      description: '',
      milestonesText: '',
    });
    setGoalModalOpen(true);
  };

  const applyQuickTemplate = () => {
    const skillLabel = goalForm.getValues('targetSkill') || learnSkills[0]?.name || 'New Skill';
    if (!goalForm.getValues('title')) {
      goalForm.setValue('title', `Build ${skillLabel} Foundations`);
    }
    goalForm.setValue(
      'milestonesText',
      `Complete core ${skillLabel} concepts\nBuild a hands-on mini project\nReview work with a mentor\nPublish final portfolio piece`
    );
  };

  return (
    <>
      <Card className="flex flex-col justify-between p-5">
        <div>
          {/* Card Header */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                <Target className="h-4.5 w-4.5 text-[#15803D]" />
                Learning Progress
              </h2>
              <Badge
                variant={analytics.avgProgress >= 75 ? 'emerald' : 'indigo'}
                className="tabular-nums"
              >
                {analytics.totalGoals > 0
                  ? `${analytics.avgProgress}% avg`
                  : `${learnSkills.length} skill${learnSkills.length === 1 ? '' : 's'}`}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={openGoalModal}>
                <Plus className="h-3.5 w-3.5" />
                Add Goal
              </Button>
              <Link
                to="/mentorships"
                className="text-xs font-medium text-[#4338CA] hover:underline dark:text-indigo-400"
              >
                Track goals
              </Link>
            </div>
          </div>

          {/* Compact KPI Strip */}
          <div className="mb-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                Overall Progress
              </p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#172033] tabular-nums dark:text-white">
                {analytics.avgProgress}%
              </p>
              <p className="text-[10px] text-[#64748B] tabular-nums dark:text-slate-400">
                {analytics.completedGoals}/{analytics.totalGoals} goals done
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                Milestones
              </p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#15803D] tabular-nums dark:text-emerald-400">
                {analytics.completedMilestones}
                <span className="text-xs font-medium text-[#64748B]">
                  /{analytics.totalMilestones}
                </span>
              </p>
              <p className="text-[10px] text-[#64748B] dark:text-slate-400">
                completed steps
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                Study Time
              </p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#4338CA] tabular-nums dark:text-indigo-400">
                {analytics.learningHours}h
              </p>
              <p className="text-[10px] text-[#64748B] tabular-nums dark:text-slate-400">
                {analytics.completedSessionsCount} session{analytics.completedSessionsCount === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          {/* Graph Mode Tabs */}
          <div
            className="mb-3 inline-flex w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-1 dark:border-slate-800 dark:bg-slate-800/60"
            role="tablist"
            aria-label="Learning progress chart views"
          >
            {CHART_TABS.map((tab) => {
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

          {/* Chart Viewport */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC]/60 p-3 dark:border-slate-800 dark:bg-slate-900/40">
            {activeTab === 'trend' && (
              <div>
                <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#64748B] dark:text-slate-400">
                  <span>6-week progress &amp; activity trajectory</span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#4338CA]" />
                      Progress %
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                      Milestones
                    </span>
                  </div>
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={analytics.trendData}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="learningProgressFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4338CA" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#4338CA" stopOpacity={0.02} />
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
                        yAxisId="pct"
                        domain={[0, 100]}
                        ticks={[0, 25, 50, 75, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 10, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        yAxisId="count"
                        orientation="right"
                        allowDecimals={false}
                        hide
                      />
                      <Tooltip content={<ChartTooltip mode="trend" />} />
                      <Bar
                        yAxisId="count"
                        dataKey="milestones"
                        fill="#15803D"
                        fillOpacity={0.75}
                        radius={[4, 4, 0, 0]}
                        barSize={14}
                      />
                      <Area
                        yAxisId="pct"
                        type="monotone"
                        dataKey="progress"
                        stroke="#4338CA"
                        strokeWidth={2.5}
                        fill="url(#learningProgressFill)"
                        dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#4338CA', strokeWidth: 2 }}
                        activeDot={{ r: 5, fill: '#4338CA', stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {activeTab === 'goals' && (
              <div>
                {analytics.goalsChartData.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center text-center">
                    <BarChart3 className="mb-2 h-8 w-8 text-[#4338CA]/50" />
                    <p className="text-xs font-semibold text-[#172033] dark:text-white">
                      No goal bars to plot yet
                    </p>
                    <p className="mt-1 max-w-xs text-[11px] text-[#64748B] dark:text-slate-400">
                      Add a learning goal with milestones to compare completion across goals.
                    </p>
                    <Button size="sm" className="mt-3" onClick={openGoalModal}>
                      <Plus className="h-3.5 w-3.5" />
                      Create Goal
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#64748B] dark:text-slate-400">
                      <span>Completion by goal (0–100%)</span>
                      <span>Showing {analytics.goalsChartData.length} goal{analytics.goalsChartData.length > 1 ? 's' : ''}</span>
                    </div>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={analytics.goalsChartData}
                          layout="vertical"
                          margin={{ top: 4, right: 36, left: 6, bottom: 4 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#CBD5E1"
                            strokeOpacity={0.45}
                            horizontal={false}
                          />
                          <XAxis
                            type="number"
                            domain={[0, 100]}
                            ticks={[0, 50, 100]}
                            tickFormatter={(v) => `${v}%`}
                            tick={{ fontSize: 10, fill: '#64748B' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={116}
                            tick={{ fontSize: 11, fill: '#64748B' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip content={<ChartTooltip mode="goals" />} />
                          <Bar
                            dataKey="progress"
                            radius={[0, 6, 6, 0]}
                            barSize={18}
                            background={{ fill: '#E2E8F0', radius: 6 }}
                          >
                            {analytics.goalsChartData.map((entry) => (
                              <Cell
                                key={entry.id}
                                fill={entry.progress === 100 ? '#15803D' : '#4338CA'}
                              />
                            ))}
                            <LabelList
                              dataKey="progress"
                              position="right"
                              formatter={(val) => `${val}%`}
                              style={{ fontSize: 11, fontWeight: 600, fill: '#4338CA' }}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="grid items-center gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#64748B] dark:text-slate-400">
                    <span>Skill readiness by topic</span>
                    <span>Baseline + goals</span>
                  </div>
                  {analytics.skillChartData.length === 0 ? (
                    <div className="flex h-44 flex-col items-center justify-center text-center">
                      <p className="text-xs font-medium text-[#64748B]">
                        Add learning skills or goals to view skill readiness.
                      </p>
                    </div>
                  ) : (
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={analytics.skillChartData}
                          margin={{ top: 10, right: 8, left: -18, bottom: 4 }}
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
                            domain={[0, 100]}
                            ticks={[0, 50, 100]}
                            tickFormatter={(v) => `${v}%`}
                            tick={{ fontSize: 10, fill: '#64748B' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip content={<ChartTooltip mode="skills" />} />
                          <Bar
                            dataKey="mastery"
                            fill="#4338CA"
                            radius={[6, 6, 0, 0]}
                            barSize={28}
                          >
                            {analytics.skillChartData.map((entry) => (
                              <Cell
                                key={entry.fullTitle}
                                fill={entry.mastery >= 75 ? '#15803D' : '#4338CA'}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Milestone Completion Donut */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-semibold text-[#172033] dark:text-white">
                    Milestone Ratio
                  </p>
                  <div className="relative h-28 w-28">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.milestonePieData}
                          dataKey="value"
                          innerRadius={32}
                          outerRadius={46}
                          paddingAngle={analytics.totalMilestones > 0 ? 3 : 0}
                          stroke="none"
                        >
                          {analytics.milestonePieData.map((slice) => (
                            <Cell key={slice.name} fill={slice.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) =>
                            analytics.totalMilestones > 0
                              ? [`${value} milestones`, name]
                              : ['Add a goal to track', 'Milestones']
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-sm font-bold text-[#172033] tabular-nums dark:text-white">
                        {analytics.totalMilestones > 0
                          ? `${Math.round(
                              (analytics.completedMilestones / analytics.totalMilestones) * 100
                            )}%`
                          : '0%'}
                      </span>
                      <span className="text-[9px] text-[#64748B]">done</span>
                    </div>
                  </div>
                  <p className="text-center text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
                    {analytics.completedMilestones} of {analytics.totalMilestones} milestones
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer: Interactive Goals Checklist or Quick Start Strip */}
        <div className="mt-4">
          {goals.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-[#C7D2FE] bg-[#EEF2FF]/60 p-3.5 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA] dark:text-indigo-400" />
                <div>
                  <p className="text-xs font-semibold text-[#172033] dark:text-white">
                    Start plotting your learning curve
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Create a personal or mentorship goal with milestones to light up your trend &amp; goal charts.
                  </p>
                </div>
              </div>
              <Button size="sm" className="shrink-0" onClick={openGoalModal}>
                <Plus className="h-3.5 w-3.5" />
                Create First Goal
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <span>Active Milestones ({goals.length})</span>
                <span>Click a goal to toggle steps</span>
              </div>
              {goals.slice(0, 3).map((goal) => {
                const isExpanded = expandedGoalId === goal._id;
                const ms = goal.milestones || [];
                const doneCount = ms.filter((m) => m.isCompleted).length;

                return (
                  <div
                    key={goal._id}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-2.5 transition-colors dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGoalId(isExpanded ? null : goal._id)
                        }
                        className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                        )}
                        <span className="truncate text-xs font-semibold text-[#172033] dark:text-slate-200">
                          {goal.title}
                        </span>
                        {(goal.targetSkill || goal.mentorship?.skillName) && (
                          <Badge variant="neutral" className="hidden sm:inline-flex">
                            {goal.targetSkill || goal.mentorship?.skillName}
                          </Badge>
                        )}
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] text-[#64748B] tabular-nums">
                          {doneCount}/{ms.length}
                        </span>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            goal.progress === 100
                              ? 'text-[#15803D] dark:text-emerald-400'
                              : 'text-[#4338CA] dark:text-indigo-400'
                          }`}
                        >
                          {goal.progress}%
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteGoalMutation.mutate(goal._id)}
                          className="rounded-md p-1 text-[#64748B] hover:text-rose-600 cursor-pointer"
                          aria-label={`Delete ${goal.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          goal.progress === 100 ? 'bg-[#15803D]' : 'bg-[#4338CA]'
                        }`}
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>

                    {isExpanded && ms.length > 0 && (
                      <div className="mt-2.5 space-y-1 border-t border-[#E5E7EB] pt-2 dark:border-slate-800">
                        {ms.map((m) => (
                          <button
                            key={m._id}
                            type="button"
                            disabled={toggleMilestoneMutation.isPending}
                            onClick={() =>
                              toggleMilestoneMutation.mutate({
                                goalId: goal._id,
                                milestoneId: m._id,
                              })
                            }
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs hover:bg-[#F8F9FC] dark:hover:bg-slate-800/60 cursor-pointer"
                          >
                            {m.isCompleted ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                            ) : (
                              <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600" />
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
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Quick Create Learning Goal Modal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Create Learning Goal"
        subtitle="Track milestones individually or link them to an active mentorship."
      >
        <form
          onSubmit={goalForm.handleSubmit((vals) => createGoalMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Goal Title"
            required
            placeholder="e.g. Master UI/UX Prototyping in Figma"
            error={goalForm.formState.errors.title?.message}
            {...goalForm.register('title')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Input
                label="Target Skill"
                placeholder="e.g. UI/UX Design"
                list="learning-skills-datalist"
                error={goalForm.formState.errors.targetSkill?.message}
                {...goalForm.register('targetSkill')}
              />
              <datalist id="learning-skills-datalist">
                {learnSkills.map((s) => (
                  <option key={s._id} value={s.name} />
                ))}
              </datalist>
            </div>

            <Input
              label="Target Date"
              type="date"
              error={goalForm.formState.errors.targetDate?.message}
              {...goalForm.register('targetDate')}
            />
          </div>

          {activeMentorships.length > 0 && (
            <Select
              label="Link to Mentorship (Optional)"
              {...goalForm.register('mentorshipId')}
            >
              <option value="">Personal Goal (No mentorship)</option>
              {activeMentorships.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.skillName} • {m.mentor?.fullName || 'Mentor'}
                </option>
              ))}
            </Select>
          )}

          <Textarea
            label="Description (Optional)"
            rows={2}
            placeholder="What outcome are you aiming for?"
            {...goalForm.register('description')}
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-sm font-medium text-[#172033] dark:text-slate-200">
                Milestones (one per line) <span className="text-rose-600">*</span>
              </label>
              <button
                type="button"
                onClick={applyQuickTemplate}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline cursor-pointer dark:text-indigo-400"
              >
                <Clock className="h-3 w-3" />
                Fill sample milestones
              </button>
            </div>
            <Textarea
              rows={4}
              placeholder={
                'Learn wireframing fundamentals\nDesign a 5-screen mobile prototype\nConduct usability testing\nPublish case study'
              }
              error={goalForm.formState.errors.milestonesText?.message}
              {...goalForm.register('milestonesText')}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createGoalMutation.isPending}>
              Create Goal
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
