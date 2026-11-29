import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Flame,
  HeartHandshake,
  Lock,
  Medal,
  Share2,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { rewardsService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, formatDateTime } from '../../utils/constants';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { LevelBadge } from '../../components/common/LevelBadge';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const ICON_MAP = {
  Award,
  Medal,
  Crown,
  Star,
  BookOpen,
  Flame,
  Compass,
  Share2,
  HeartHandshake,
  UserCheck,
  Users,
};

export const RewardsPage = () => {
  const { user, refreshAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [badgeFilter, setBadgeFilter] = useState('all');
  const [confirmWorkshop, setConfirmWorkshop] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['rewards-overview'],
    queryFn: rewardsService.getOverview,
  });

  const bookWorkshopMutation = useMutation({
    mutationFn: (id) => rewardsService.bookWorkshop(id),
    onSuccess: async (res) => {
      await refreshAuth();
      queryClient.invalidateQueries({ queryKey: ['rewards-overview'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
      toast.success(res.message);
      setConfirmWorkshop(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
      setConfirmWorkshop(null);
    },
  });

  if (isLoading) return <CardSkeleton count={4} />;
  if (isError) return <ErrorState description={getErrorMessage(error)} onRetry={refetch} />;

  const wallet = data?.wallet;
  const levelInfo = data?.levelInfo;
  const levels = data?.levels || [];
  const earningRules = data?.earningRules || [];
  const spendingRules = data?.spendingRules || [];
  const achievements = data?.achievements || [];
  const workshops = data?.workshops || [];

  const earnedBadges = achievements.filter((a) => a.isUnlocked);
  const lockedBadges = achievements.filter((a) => !a.isUnlocked);

  const visibleAchievements =
    badgeFilter === 'earned'
      ? earnedBadges
      : badgeFilter === 'locked'
      ? lockedBadges
      : achievements;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Rewards, Levels & Achievements
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Progress through community tiers, unlock achievement badges, and redeem credits for workshops.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/wallet">
            <Button variant="outline" size="sm">
              Wallet ({wallet?.balance ?? 0} cr)
            </Button>
          </Link>
          <Link to="/leaderboard">
            <Button size="sm">Leaderboard</Button>
          </Link>
        </div>
      </div>

      {/* Level Progression Card */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Your Progression Tier
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                {levelInfo?.currentLevel?.name || 'Beginner'}
              </h2>
              <LevelBadge levelName={levelInfo?.currentLevel?.name} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Levels are calculated from <strong>lifetime credits earned</strong> ({wallet?.totalEarned ?? 0} cr)—spending credits never lowers your level.
            </p>
          </div>
          <div className="rounded-2xl bg-indigo-50 px-5 py-3 text-right dark:bg-indigo-950/50">
            <p className="text-xs text-indigo-600 dark:text-indigo-300">Lifetime Earned</p>
            <p className="text-2xl font-extrabold text-indigo-700 dark:text-indigo-200">
              {wallet?.totalEarned ?? 0} cr
            </p>
          </div>
        </div>

        {levelInfo?.nextLevel ? (
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{levelInfo.progressPercent}% toward {levelInfo.nextLevel.name}</span>
              <span>{levelInfo.creditsToNextLevel} credits remaining</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm font-medium text-amber-600 dark:text-amber-400">
            You have reached the highest tier: Skill Master!
          </p>
        )}

        {/* All Tiers Strip */}
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          {levels.map((lvl) => {
            const isCurrent = lvl.name === levelInfo?.currentLevel?.name;
            return (
              <div
                key={lvl._id}
                className={`rounded-xl border p-3 ${
                  isCurrent
                    ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {lvl.name}
                  </span>
                  {isCurrent && <Badge variant="indigo">Current</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {lvl.maxCredits !== null
                    ? `${lvl.minCredits}–${lvl.maxCredits} lifetime cr`
                    : `${lvl.minCredits}+ lifetime cr`}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Achievements & Badges */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Achievements & Badges ({earnedBadges.length} / {achievements.length} unlocked)
            </h2>
            <p className="text-xs text-slate-500">
              Earned automatically when mentorship, learning, and community milestones are met.
            </p>
          </div>
          <div className="flex gap-1.5">
            {[
              { id: 'all', label: `All (${achievements.length})` },
              { id: 'earned', label: `Earned (${earnedBadges.length})` },
              { id: 'locked', label: `Locked (${lockedBadges.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBadgeFilter(t.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  badgeFilter === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAchievements.map((ach) => {
            const Icon = ICON_MAP[ach.icon] || Award;
            return (
              <Card
                key={ach._id}
                className={`flex flex-col justify-between p-5 transition-all ${
                  ach.isUnlocked
                    ? 'border-indigo-200 dark:border-indigo-800/70'
                    : 'opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                        ach.isUnlocked
                          ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {ach.isUnlocked ? (
                      <Badge variant="emerald">
                        <CheckCircle2 className="h-3 w-3" />
                        Unlocked
                      </Badge>
                    ) : (
                      <Badge variant="neutral">
                        <Lock className="h-3 w-3" />
                        Locked
                      </Badge>
                    )}
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 dark:text-white">{ach.name}</h3>
                      <span className="text-[11px] capitalize text-slate-400">
                        • {ach.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="mb-1 flex justify-between text-[11px] text-slate-500">
                    <span>
                      Progress: {ach.progress} / {ach.target}
                    </span>
                    <span>{ach.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ach.isUnlocked ? 'bg-emerald-500' : 'bg-indigo-500'
                      }`}
                      style={{ width: `${ach.progressPercent}%` }}
                    />
                  </div>
                  {ach.unlockedAt && (
                    <p className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                      Unlocked on {formatDate(ach.unlockedAt)}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Community Workshops (Spend Credits) */}
      <section className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <Sparkles className="h-5 w-5 text-violet-600" />
            Special Community Workshops
          </h2>
          <p className="text-xs text-slate-500">
            Redeem your SkillSwap Credits to join live expert-led group workshops.
          </p>
        </div>

        {workshops.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No upcoming workshops"
            description="Check back soon for live community workshops."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {workshops.map((w) => {
              const isJoined = (w.attendees || []).some((id) => String(id) === String(user?._id));
              const spotsLeft = Math.max(0, w.capacity - (w.attendees?.length || 0));
              return (
                <Card key={w._id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="violet">{w.category?.name || 'Workshop'}</Badge>
                      <Badge variant="amber">{w.creditCost} credits</Badge>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                      {w.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                      {w.description}
                    </p>
                    <p className="mt-3 text-xs text-slate-500">
                      Hosted by <strong>{w.host?.fullName}</strong> • {formatDateTime(w.scheduledDate)} • {spotsLeft} spots left
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {isJoined ? (
                      <Badge variant="emerald">Seat Reserved</Badge>
                    ) : (
                      <Button
                        size="sm"
                        disabled={spotsLeft === 0}
                        onClick={() => setConfirmWorkshop(w)}
                      >
                        <Coins className="h-3.5 w-3.5" />
                        Join Workshop ({w.creditCost} cr)
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Configurable Earning & Spending Rules Guide */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
            How to Earn Credits
          </h3>
          <div className="space-y-2.5">
            {earningRules.map((rule) => (
              <div
                key={rule._id}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-800"
              >
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">{rule.label}</p>
                  <p className="text-xs text-slate-500">{rule.description}</p>
                </div>
                <Badge variant="emerald" className="shrink-0">
                  +{rule.creditAmount} cr
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
            How to Spend Credits
          </h3>
          <div className="space-y-2.5">
            {spendingRules.map((rule) => (
              <div
                key={rule._id}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-800"
              >
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">{rule.label}</p>
                  <p className="text-xs text-slate-500">{rule.description}</p>
                </div>
                <Badge variant="neutral" className="shrink-0">
                  {rule.creditAmount} cr
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmWorkshop)}
        onClose={() => setConfirmWorkshop(null)}
        onConfirm={() => bookWorkshopMutation.mutate(confirmWorkshop._id)}
        loading={bookWorkshopMutation.isPending}
        variant="primary"
        title={`Join "${confirmWorkshop?.title}"?`}
        description={`Cost: ${confirmWorkshop?.creditCost} credits • Your current balance: ${
          wallet?.balance ?? 0
        } credits • Remaining after booking: ${
          (wallet?.balance ?? 0) - (confirmWorkshop?.creditCost ?? 0)
        } credits.`}
        confirmLabel="Confirm Seat"
      />
    </div>
  );
};
