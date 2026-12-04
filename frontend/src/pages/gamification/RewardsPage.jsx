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
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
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
      <PageHeroBanner
        compact
        image="/images/skills-workshop.jpg"
        imageAlt="Design & skills workshop desk"
        eyebrow="Milestones & Badges"
        title="Rewards, Levels & Achievements"
        subtitle="Progress through community tiers, unlock achievement badges, and redeem credits for guided workshops."
        rightContent={
          <div className="flex flex-wrap gap-2">
            <Link to="/wallet">
              <Button size="sm" className="bg-white text-[#1C3593] tabular-nums hover:bg-indigo-50">
                Wallet ({wallet?.balance ?? 0} cr)
              </Button>
            </Link>
            <Link to="/leaderboard">
              <Button
                variant="outline"
                size="sm"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                Leaderboard
              </Button>
            </Link>
          </div>
        }
      />

      {/* Level Progression Card */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Your Progression Tier
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                {levelInfo?.currentLevel?.name || 'Beginner'}
              </h2>
              <LevelBadge levelName={levelInfo?.currentLevel?.name} />
            </div>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              Levels are calculated from <strong>lifetime credits earned</strong> (
              {wallet?.totalEarned ?? 0} cr)—spending credits never lowers your tier.
            </p>
          </div>
          <div className="rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF] px-5 py-3 text-right dark:border-indigo-900 dark:bg-indigo-950/50">
            <p className="text-xs text-[#4338CA] dark:text-indigo-300">Lifetime Earned</p>
            <p className="font-display text-2xl font-extrabold text-[#4338CA] tabular-nums dark:text-indigo-200">
              {wallet?.totalEarned ?? 0} cr
            </p>
          </div>
        </div>

        {levelInfo?.nextLevel ? (
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-xs font-medium text-[#172033] tabular-nums dark:text-slate-300">
              <span>
                {levelInfo.progressPercent}% toward {levelInfo.nextLevel.name}
              </span>
              <span>{levelInfo.creditsToNextLevel} credits remaining</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#4338CA] transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm font-medium text-[#D97706] dark:text-amber-400">
            You have reached the highest community tier: Skill Master.
          </p>
        )}

        {/* All Tiers Strip */}
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          {levels.map((lvl) => {
            const isCurrent = lvl.name === levelInfo?.currentLevel?.name;
            return (
              <div
                key={lvl._id}
                className={`rounded-xl border p-3.5 ${
                  isCurrent
                    ? 'border-[#4338CA] bg-[#EEF2FF] dark:border-indigo-400 dark:bg-indigo-950/40'
                    : 'border-[#E5E7EB] bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-800/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#172033] dark:text-white">
                    {lvl.name}
                  </span>
                  {isCurrent && <Badge variant="indigo">Current</Badge>}
                </div>
                <p className="mt-1 text-xs text-[#64748B] tabular-nums">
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
            <h2 className="font-display text-lg font-semibold text-[#172033] tabular-nums dark:text-white">
              Achievements &amp; Badges ({earnedBadges.length} / {achievements.length} unlocked)
            </h2>
            <p className="text-xs text-[#64748B]">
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
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                  badgeFilter === t.id
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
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
                    ? 'border-[#C7D2FE] dark:border-indigo-800/70'
                    : 'opacity-85'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                        ach.isUnlocked
                          ? 'border-[#3730A3] bg-[#4338CA] text-white'
                          : 'border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] dark:border-slate-700 dark:bg-slate-800'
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
                      <h3 className="font-semibold text-[#172033] dark:text-white">{ach.name}</h3>
                      <span className="text-[11px] capitalize text-[#64748B]">
                        • {ach.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
                  <div className="mb-1 flex justify-between text-[11px] text-[#64748B] tabular-nums">
                    <span>
                      Progress: {ach.progress} / {ach.target}
                    </span>
                    <span>{ach.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F8F9FC] dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ach.isUnlocked ? 'bg-[#15803D]' : 'bg-[#4338CA]'
                      }`}
                      style={{ width: `${ach.progressPercent}%` }}
                    />
                  </div>
                  {ach.unlockedAt && (
                    <p className="mt-2 text-[11px] font-medium text-[#15803D] dark:text-emerald-400">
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
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#172033] dark:text-white">
            <Calendar className="h-5 w-5 text-[#4338CA]" />
            Community Group Workshops
          </h2>
          <p className="text-xs text-[#64748B]">
            Redeem your SkillSwap Credits to join live mentor-led workshops.
          </p>
        </div>

        {workshops.length === 0 ? (
          <EmptyState
            icon={Calendar}
            illustration="calendar"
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
                      <Badge variant="indigo">{w.category?.name || 'Workshop'}</Badge>
                      <Badge variant="amber" className="tabular-nums">
                        {w.creditCost} credits
                      </Badge>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-[#172033] dark:text-white">
                      {w.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-300">
                      {w.description}
                    </p>
                    <p className="mt-3 text-xs text-[#64748B] tabular-nums">
                      Hosted by <strong>{w.host?.fullName}</strong> •{' '}
                      {formatDateTime(w.scheduledDate)} • {spotsLeft} spots left
                    </p>
                  </div>

                  <div className="mt-4 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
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

      {/* Earning & Spending Rules Guide */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 font-display text-base font-semibold text-[#172033] dark:text-white">
            How to Earn Credits
          </h3>
          <div className="space-y-2.5">
            {earningRules.map((rule) => (
              <div
                key={rule._id}
                className="flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm dark:border-slate-800"
              >
                <div>
                  <p className="font-medium text-[#172033] dark:text-slate-200">{rule.label}</p>
                  <p className="text-xs text-[#64748B]">{rule.description}</p>
                </div>
                <Badge variant="emerald" className="shrink-0 tabular-nums">
                  +{rule.creditAmount} cr
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 font-display text-base font-semibold text-[#172033] dark:text-white">
            How to Spend Credits
          </h3>
          <div className="space-y-2.5">
            {spendingRules.map((rule) => (
              <div
                key={rule._id}
                className="flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm dark:border-slate-800"
              >
                <div>
                  <p className="font-medium text-[#172033] dark:text-slate-200">{rule.label}</p>
                  <p className="text-xs text-[#64748B]">{rule.description}</p>
                </div>
                <Badge variant="neutral" className="shrink-0 tabular-nums">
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
