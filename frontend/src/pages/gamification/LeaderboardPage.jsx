import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Crown, Medal, Trophy } from 'lucide-react';
import { leaderboardService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Card } from '../../components/common/Card';
import { LevelBadge } from '../../components/common/LevelBadge';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState, StarRating } from '../../components/common/States';

const CATEGORIES = [
  { id: 'overall', label: 'Overall Community Leaders' },
  { id: 'mentors', label: 'Top Mentors' },
  { id: 'learners', label: 'Top Learners' },
  { id: 'contributors', label: 'Top Contributors' },
];

const PERIODS = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all', label: 'All Time' },
];

export const LeaderboardPage = () => {
  const [type, setType] = useState('overall');
  const [period, setPeriod] = useState('all');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['leaderboard', type, period],
    queryFn: () => leaderboardService.getLeaderboard({ type, period, limit: 20 }),
  });

  const entries = data?.leaderboard || [];
  const topThree = entries.slice(0, 3);

  const podiumStyles = {
    1: 'border-[#FDE68A] bg-[#FFFBEB]/60 dark:border-amber-700/70 dark:bg-amber-950/20',
    2: 'border-[#C7D2FE] bg-[#EEF2FF]/60 dark:border-indigo-800/70 dark:bg-indigo-950/20',
    3: 'border-[#E5E7EB] bg-white dark:border-slate-700 dark:bg-slate-900',
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        livePulse
        image="/images/mentors-community.jpg"
        imageAlt="Practitioners collaborating"
        eyebrow="Community Rankings"
        title="Community Leaderboard"
        subtitle="Rankings are derived from real lifetime and period contributions—never current wallet balance."
        rightContent={
          <div
            role="group"
            aria-label="Ranking time period"
            className="inline-flex rounded-2xl border border-white/20 bg-white/10 p-1.5 backdrop-blur-md"
          >
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                aria-pressed={period === p.id}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  period === p.id
                    ? 'bg-white text-[#1C3593] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3 dark:border-slate-800">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setType(c.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              type === c.id
                ? 'bg-[#4338CA] text-white'
                : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <CardSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={Trophy}
          illustration="default"
          title="No activity in this period yet"
          description="Try switching to Monthly or All Time to see community leaders."
        />
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid gap-4 md:grid-cols-3">
            {topThree.map((entry) => (
              <Card
                key={entry.user._id}
                className={`relative flex flex-col items-center p-6 text-center ${
                  podiumStyles[entry.rank] || ''
                }`}
              >
                <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#172033] tabular-nums dark:text-slate-300">
                  {entry.rank === 1 ? (
                    <Crown className="h-4.5 w-4.5 text-[#D97706]" />
                  ) : (
                    <Medal
                      className={`h-4.5 w-4.5 ${
                        entry.rank === 2 ? 'text-[#4338CA]' : 'text-[#64748B]'
                      }`}
                    />
                  )}
                  Rank #{entry.rank}
                </div>

                <Avatar src={entry.user.profileImage} name={entry.user.fullName} size="lg" />

                <Link
                  to={`/profile/${entry.user._id}`}
                  className="mt-3 text-base font-bold text-[#172033] hover:text-[#4338CA] dark:text-white"
                >
                  {entry.user.fullName}
                </Link>
                <p className="mt-0.5 line-clamp-1 text-xs text-[#64748B]">{entry.user.headline}</p>

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
                  <LevelBadge levelName={entry.user.levelName} />
                </div>

                <div className="mt-4 grid w-full grid-cols-2 gap-2 border-t border-[#E5E7EB] pt-3 text-xs tabular-nums dark:border-slate-800">
                  <div>
                    <p className="text-[#64748B]">{entry.metricLabel}</p>
                    <p className="font-bold text-[#4338CA] dark:text-indigo-400">
                      {entry.score} pts
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Mentorships</p>
                    <p className="font-bold text-[#172033] dark:text-white">
                      {entry.completedMentorships}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Full Rankings Table */}
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FC] text-xs uppercase text-[#64748B] dark:border-slate-800 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Period Credits</th>
                  <th className="px-4 py-3">Mentorships</th>
                  <th className="px-4 py-3">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {entries.map((entry) => (
                  <tr key={entry.user._id} className="hover:bg-[#F8F9FC] dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-bold text-[#172033] tabular-nums dark:text-slate-200">
                      #{entry.rank}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/profile/${entry.user._id}`}
                        className="flex items-center gap-3 hover:text-[#4338CA]"
                      >
                        <Avatar
                          src={entry.user.profileImage}
                          name={entry.user.fullName}
                          size="sm"
                        />
                        <div>
                          <p className="font-semibold text-[#172033] dark:text-white">
                            {entry.user.fullName}
                          </p>
                          <p className="line-clamp-1 text-xs text-[#64748B]">
                            {entry.user.headline}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <LevelBadge levelName={entry.user.levelName} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <Badge variant="indigo">{entry.score} pts</Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
                      +{entry.creditsEarned} cr
                    </td>
                    <td className="px-4 py-3 text-[#172033] tabular-nums dark:text-slate-300">
                      {entry.completedMentorships} ({entry.completedSessions} sessions)
                    </td>
                    <td className="px-4 py-3">
                      <StarRating
                        rating={entry.user.averageRating}
                        totalReviews={entry.user.totalReviews}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
};
