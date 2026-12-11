import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Copy,
  Gift,
  GraduationCap,
  Handshake,
  Receipt,
  RefreshCcw,
  Trophy,
  Wallet,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { walletService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/constants';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { LevelBadge } from '../../components/common/LevelBadge';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { AnimatedCounter, RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState, Pagination } from '../../components/common/States';

const TX_FILTERS = [
  { id: 'all', label: 'All Transactions' },
  { id: 'earned', label: 'Earned' },
  { id: 'spent', label: 'Spent' },
  { id: 'refunded', label: 'Refunded' },
  { id: 'pending', label: 'Pending' },
];

const TX_TYPE_LABELS = {
  WELCOME_BONUS: 'Starter Credits',
  QUIZ_REWARD: 'Post-Session Quiz',
  PRACTICE_REWARD: 'Practice Drill',
  ASSIGNMENT_REWARD: 'Assignment Reward',
  EXAM_REWARD: 'Exam Reward',
  SESSION_REWARD: 'Session Reward',
  SESSION_BOOKING: 'Session Booking',
  RESOURCE_REWARD: 'Resource Reward',
  FEEDBACK_REWARD: 'Feedback Reward',
  PROFILE_COMPLETION: 'Profile Completion',
  REFERRAL_REWARD: 'Referral Reward',
  WORKSHOP_BOOKING: 'Workshop Booking',
  PREMIUM_RESOURCE: 'Premium Resource',
  REFUND: 'Refund',
  ADMIN_ADJUSTMENT: 'Admin Adjustment',
};

export const WalletPage = () => {
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const {
    data: walletData,
    isLoading: walletLoading,
    isError: walletError,
    error: walletErrObj,
    refetch: refetchWallet,
  } = useQuery({
    queryKey: ['wallet'],
    queryFn: walletService.getWallet,
  });

  const {
    data: txData,
    isLoading: txLoading,
    isError: txError,
    error: txErrObj,
    refetch: refetchTx,
  } = useQuery({
    queryKey: ['wallet-transactions', filter, page],
    queryFn: () => walletService.getTransactions({ filter, page, limit: 10 }),
  });

  const wallet = walletData?.wallet;
  const levelInfo = wallet?.levelInfo;
  const transactions = txData?.transactions || [];
  const pagination = txData?.pagination || {};

  const handleCopyReferral = () => {
    if (!wallet?.referralCode) return;
    navigator.clipboard?.writeText(wallet.referralCode);
    toast.success(`Copied referral code: ${wallet.referralCode}`);
  };

  if (walletLoading) return <CardSkeleton count={4} />;
  if (walletError) {
    return <ErrorState description={getErrorMessage(walletErrObj)} onRetry={refetchWallet} />;
  }

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        image="/images/resources-library.jpg"
        imageAlt="Curated learning workspace"
        eyebrow="Credits & Economy"
        title="My Wallet"
        subtitle="Track your SkillSwap Credits, mentorship earnings, session bookings, and referral bonuses."
        rightContent={
          <div className="flex flex-wrap gap-2">
            <Link to="/rewards">
              <Button variant="hero" size="sm">
                <Trophy className="h-4 w-4 text-[#D97706]" />
                Explore Rewards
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

      {/* Balance Card + Referral */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col justify-between border-[#3730A3] bg-[#4338CA] p-6 text-white lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-100">
                <Wallet className="h-4 w-4" />
                Available SkillSwap Credits
              </p>
              <p className="mt-2 font-display text-4xl font-extrabold tracking-tight tabular-nums">
                {wallet?.balance ?? 0}{' '}
                <span className="text-lg font-medium text-indigo-100">credits</span>
              </p>
              <p className="mt-1 text-xs text-indigo-100/90">
                Community credits earned by mentoring and contributing—not real currency or cash.
              </p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3">
              <p className="text-[11px] uppercase tracking-wider text-indigo-100">Current Level</p>
              <p className="mt-1 text-base font-bold">{levelInfo?.currentLevel?.name || 'Beginner'}</p>
              <p className="text-xs text-indigo-100 tabular-nums">
                {wallet?.totalEarned ?? 0} lifetime credits
              </p>
            </div>
          </div>

          {levelInfo?.nextLevel && (
            <div className="mt-5">
              <div className="mb-1.5 flex justify-between text-xs text-indigo-100 tabular-nums">
                <span>Progress to {levelInfo.nextLevel.name}</span>
                <span>{levelInfo.creditsToNextLevel} credits remaining</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </Card>

        <Card className="flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#172033] dark:text-white">
              <Gift className="h-4.5 w-4.5 text-[#4338CA]" />
              Invite &amp; Earn +20 Credits
            </div>
            <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
              Share your referral code with peers. Earn +20 credits when they sign up and verify
              their account.
            </p>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800">
              <code className="font-mono text-sm font-bold text-[#4338CA] dark:text-indigo-400">
                {wallet?.referralCode || '—'}
              </code>
              <Button variant="ghost" size="sm" onClick={handleCopyReferral}>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-[#64748B]">
            <span>Level Status</span>
            <LevelBadge levelName={levelInfo?.currentLevel?.name} />
          </div>
        </Card>
      </div>

      {/* Summary Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Credits Earned',
            value: wallet?.totalEarned ?? 0,
            icon: ArrowDownLeft,
            color: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-400',
          },
          {
            label: 'Total Credits Spent',
            value: wallet?.totalSpent ?? 0,
            icon: ArrowUpRight,
            color: 'border-rose-200 bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
          },
          {
            label: 'Received from Mentorships',
            value: wallet?.mentorshipEarned ?? 0,
            icon: Handshake,
            color: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/50 dark:text-indigo-400',
          },
          {
            label: 'Used for Learning',
            value: wallet?.learningSpent ?? 0,
            icon: GraduationCap,
            color: 'border-[#FDE68A] bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-400',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  {stat.label}
                </span>
                <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${stat.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
                {stat.value} <span className="text-xs font-normal text-[#64748B]">cr</span>
              </p>
            </Card>
          );
        })}
      </div>

      {/* Transaction History */}
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Receipt className="h-4.5 w-4.5 text-[#4338CA]" />
              Transaction History
            </h2>
            <p className="text-xs text-[#64748B] tabular-nums">
              Immutable audit log of all credit movements ({pagination.total ?? transactions.length}{' '}
              total).
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TX_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilter(f.id);
                  setPage(1);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === f.id
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {txLoading ? (
          <CardSkeleton count={3} />
        ) : txError ? (
          <ErrorState description={getErrorMessage(txErrObj)} onRetry={refetchTx} />
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={Coins}
            illustration="wallet"
            title="No transactions found"
            description="Earn credits by teaching sessions, completing your profile, or sharing resources."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E7EB] bg-[#F8F9FC] text-xs uppercase text-[#64748B] dark:border-slate-800 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-4 py-3">Transaction</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Related</th>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                  {transactions.map((tx) => {
                    const isCredit = tx.direction === 'credit';
                    const isRefund = tx.type === 'REFUND';
                    return (
                      <tr key={tx._id} className="hover:bg-[#F8F9FC] dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[#172033] dark:text-white">
                            {tx.description}
                          </p>
                          <p className="font-mono text-[11px] text-[#64748B]">
                            ID: {tx._id.slice(-10).toUpperCase()}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={isRefund ? 'amber' : isCredit ? 'emerald' : 'neutral'}>
                            {isRefund && <RefreshCcw className="h-3 w-3" />}
                            {TX_TYPE_LABELS[tx.type] || tx.type}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#64748B]">
                          {tx.relatedEntityType || 'Platform'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                          {formatDateTime(tx.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge
                            variant={
                              tx.status === 'completed'
                                ? 'emerald'
                                : tx.status === 'pending'
                                ? 'amber'
                                : 'rose'
                            }
                            className="capitalize"
                          >
                            {tx.status}
                          </Badge>
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right font-bold tabular-nums whitespace-nowrap ${
                            isCredit
                              ? 'text-[#15803D] dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {tx.amount} cr
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page || 1}
              totalPages={pagination.totalPages || 1}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
};
