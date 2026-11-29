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

  const podiumColors = {
    1: 'border-amber-300 bg-gradient-to-b from-amber-50/80 to-white dark:border-amber-700/70 dark:from-amber-950/30 dark:to-slate-900',
    2: 'border-slate-300 bg-gradient-to-b from-slate-100/80 to-white dark:border-slate-700 dark:from-slate-800/50 dark:to-slate-900',
    3: 'border-orange-300 bg-gradient-to-b from-orange-50/70 to-white dark:border-orange-800/60 dark:from-orange-950/25 dark:to-slate-900',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Community Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Rankings are derived from real lifetime & period contributions—never current wallet balance.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                period === p.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setType(c.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              type === c.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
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
                  podiumColors[entry.rank] || ''
                }`}
              >
                <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {entry.rank === 1 ? (
                    <Crown className="h-4.5 w-4.5 text-amber-500" />
                  ) : (
                    <Medal
                      className={`h-4.5 w-4.5 ${
                        entry.rank === 2 ? 'text-slate-400' : 'text-orange-500'
                      }`}
                    />
                  )}
                  Rank #{entry.rank}
                </div>

                <Avatar src={entry.user.profileImage} name={entry.user.fullName} size="lg" />

                <Link
                  to={`/profile/${entry.user._id}`}
                  className="mt-3 text-base font-bold text-slate-900 hover:text-indigo-600 dark:text-white"
                >
                  {entry.user.fullName}
                </Link>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{entry.user.headline}</p>

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
                  <LevelBadge levelName={entry.user.levelName} />
                </div>

                <div className="mt-4 grid w-full grid-cols-2 gap-2 border-t border-slate-200/70 pt-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="text-slate-400">{entry.metricLabel}</p>
                    <p className="font-bold text-indigo-600 dark:text-indigo-400">
                      {entry.score} pts
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Mentorships</p>
                    <p className="font-bold text-slate-900 dark:text-white">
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
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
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
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {entries.map((entry) => (
                  <tr key={entry.user._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">
                      #{entry.rank}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/profile/${entry.user._id}`}
                        className="flex items-center gap-3 hover:text-indigo-600"
                      >
                        <Avatar
                          src={entry.user.profileImage}
                          name={entry.user.fullName}
                          size="sm"
                        />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {entry.user.fullName}
                          </p>
                          <p className="line-clamp-1 text-xs text-slate-500">
                            {entry.user.headline}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <LevelBadge levelName={entry.user.levelName} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="indigo">{entry.score} pts</Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-600 dark:text-emerald-400">
                      +{entry.creditsEarned} cr
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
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
