import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Award,
  Coins,
  Plus,
  Save,
  Sliders,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/constants';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Input, Select, Textarea } from '../common/FormControls';
import { CardSkeleton, ErrorState, Pagination } from '../common/States';

export const AdminCreditsTab = () => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [txPage, setTxPage] = useState(1);

  const [adjustForm, setAdjustForm] = useState({
    userId: '',
    direction: 'credit',
    amount: 20,
    reason: '',
  });

  const [workshopForm, setWorkshopForm] = useState({
    title: '',
    description: '',
    scheduledDate: '',
    durationMinutes: 90,
    creditCost: 50,
    capacity: 30,
    meetingLink: '',
  });

  const [editableRules, setEditableRules] = useState([]);
  const [editableLevels, setEditableLevels] = useState([]);
  const [editableAchievements, setEditableAchievements] = useState([]);

  const { data: overviewData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-credits-overview'],
    queryFn: adminService.getCreditsOverview,
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users-for-credits'],
    queryFn: () => adminService.getUsers({}),
  });

  const { data: txData } = useQuery({
    queryKey: ['admin-credit-transactions', suspiciousOnly, txPage],
    queryFn: () =>
      adminService.getCreditTransactions({
        suspicious: suspiciousOnly ? 'true' : '',
        page: txPage,
        limit: 12,
      }),
  });

  useEffect(() => {
    if (overviewData?.rules) setEditableRules(overviewData.rules);
    if (overviewData?.levels) setEditableLevels(overviewData.levels);
    if (overviewData?.achievements) setEditableAchievements(overviewData.achievements);
  }, [overviewData]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-credits-overview'] });
    queryClient.invalidateQueries({ queryKey: ['admin-credit-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['rewards-overview'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
  };

  const adjustMutation = useMutation({
    mutationFn: () => adminService.adjustCredits(adjustForm),
    onSuccess: (res) => {
      invalidate();
      toast.success(res.message);
      setAdjustForm((p) => ({ ...p, reason: '' }));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rulesMutation = useMutation({
    mutationFn: () =>
      adminService.updateRewardRules(
        editableRules.map((r) => ({
          activity: r.activity,
          creditAmount: Number(r.creditAmount),
          isActive: Boolean(r.isActive),
        }))
      ),
    onSuccess: () => {
      invalidate();
      toast.success('Reward rules saved!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const levelsMutation = useMutation({
    mutationFn: () =>
      adminService.updateLevels(
        editableLevels.map((l) => ({
          slug: l.slug,
          name: l.name,
          minCredits: Number(l.minCredits),
          maxCredits: l.maxCredits === '' || l.maxCredits === null ? null : Number(l.maxCredits),
        }))
      ),
    onSuccess: () => {
      invalidate();
      toast.success('Level thresholds saved!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const achievementsMutation = useMutation({
    mutationFn: () =>
      adminService.updateAchievements(
        editableAchievements.map((a) => ({
          key: a.key,
          name: a.name,
          description: a.description,
          isActive: Boolean(a.isActive),
          target: Number(a.criteria?.target || 1),
        }))
      ),
    onSuccess: () => {
      invalidate();
      toast.success('Achievements configuration saved!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const workshopMutation = useMutation({
    mutationFn: () => adminService.createWorkshop(workshopForm),
    onSuccess: () => {
      invalidate();
      toast.success('Community workshop created!');
      setWorkshopForm({
        title: '',
        description: '',
        scheduledDate: '',
        durationMinutes: 90,
        creditCost: 50,
        capacity: 30,
        meetingLink: '',
      });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (isLoading) return <CardSkeleton count={4} />;
  if (isError) return <ErrorState description={getErrorMessage(error)} onRetry={refetch} />;

  const overview = overviewData?.overview || {};
  const referrals = overviewData?.referrals || [];
  const transactions = txData?.transactions || [];
  const txPagination = txData?.pagination || {};
  const users = usersData?.users || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Credits Earned', value: overview.totalEarned ?? 0, icon: Coins },
          { label: 'Total Credits Spent', value: overview.totalSpent ?? 0, icon: Sparkles },
          { label: 'Active Wallet Balances', value: overview.totalBalance ?? 0, icon: Wallet },
          { label: 'Suspicious Transactions', value: overview.suspiciousCount ?? 0, icon: AlertTriangle },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#64748B]">{item.label}</span>
                <Icon className="h-4.5 w-4.5 text-[#4338CA]" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
                {item.value}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Auditable Manual Credit Adjustment + Create Workshop */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-1 font-display text-base font-semibold text-[#172033] dark:text-white">
            Auditable Credit Adjustment
          </h3>
          <p className="mb-4 text-xs text-[#64748B]">
            Every adjustment creates a permanent transaction record with a mandatory audit reason.
          </p>
          <div className="space-y-3">
            <Select
              label="User"
              value={adjustForm.userId}
              onChange={(e) => setAdjustForm((p) => ({ ...p, userId: e.target.value }))}
            >
              <option value="">Select user...</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.fullName} ({u.email})
                </option>
              ))}
            </Select>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Action"
                value={adjustForm.direction}
                onChange={(e) => setAdjustForm((p) => ({ ...p, direction: e.target.value }))}
              >
                <option value="credit">Add Credits (+)</option>
                <option value="debit">Deduct Credits (-)</option>
              </Select>
              <Input
                label="Amount"
                type="number"
                min="1"
                value={adjustForm.amount}
                onChange={(e) => setAdjustForm((p) => ({ ...p, amount: e.target.value }))}
              />
            </div>
            <Input
              label="Mandatory Audit Reason"
              placeholder="e.g. Verified bug bounty contribution"
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm((p) => ({ ...p, reason: e.target.value }))}
            />
            <Button
              onClick={() => adjustMutation.mutate()}
              disabled={!adjustForm.userId || adjustForm.reason.trim().length < 5}
              loading={adjustMutation.isPending}
            >
              Record Credit Adjustment
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-1 font-display text-base font-semibold text-[#172033] dark:text-white">
            Create Community Workshop
          </h3>
          <p className="mb-4 text-xs text-[#64748B]">
            Publish credit-bookable community workshops on the Rewards page.
          </p>
          <div className="space-y-3">
            <Input
              label="Workshop Title"
              value={workshopForm.title}
              onChange={(e) => setWorkshopForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Cloud Security Essentials"
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Scheduled Date"
                type="datetime-local"
                value={workshopForm.scheduledDate}
                onChange={(e) => setWorkshopForm((p) => ({ ...p, scheduledDate: e.target.value }))}
              />
              <Input
                label="Credit Cost"
                type="number"
                value={workshopForm.creditCost}
                onChange={(e) => setWorkshopForm((p) => ({ ...p, creditCost: e.target.value }))}
              />
              <Input
                label="Capacity"
                type="number"
                value={workshopForm.capacity}
                onChange={(e) => setWorkshopForm((p) => ({ ...p, capacity: e.target.value }))}
              />
            </div>
            <Textarea
              label="Description"
              rows={2}
              value={workshopForm.description}
              onChange={(e) => setWorkshopForm((p) => ({ ...p, description: e.target.value }))}
            />
            <Button
              onClick={() => workshopMutation.mutate()}
              disabled={!workshopForm.title || !workshopForm.scheduledDate}
              loading={workshopMutation.isPending}
            >
              <Plus className="h-4 w-4" />
              Publish Workshop
            </Button>
          </div>
        </Card>
      </div>

      {/* Reward Rules Editor */}
      <Card className="p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Sliders className="h-4.5 w-4.5 text-[#4338CA]" />
              Earning &amp; Spending Credit Rules
            </h3>
            <p className="text-xs text-[#64748B]">
              Update platform credit values or toggle rules on/off dynamically.
            </p>
          </div>
          <Button size="sm" onClick={() => rulesMutation.mutate()} loading={rulesMutation.isPending}>
            <Save className="h-3.5 w-3.5" />
            Save Rules
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {editableRules.map((rule, idx) => (
            <div
              key={rule.activity}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3 text-sm dark:border-slate-800"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant={rule.category === 'earning' ? 'emerald' : 'neutral'}>
                    {rule.category}
                  </Badge>
                  <p className="truncate font-medium text-[#172033] dark:text-white">
                    {rule.label}
                  </p>
                </div>
                <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#64748B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rule.isActive}
                    onChange={(e) => {
                      const next = [...editableRules];
                      next[idx] = { ...next[idx], isActive: e.target.checked };
                      setEditableRules(next);
                    }}
                  />
                  Rule Active
                </label>
              </div>
              <input
                type="number"
                min="0"
                value={rule.creditAmount}
                onChange={(e) => {
                  const next = [...editableRules];
                  next[idx] = { ...next[idx], creditAmount: e.target.value };
                  setEditableRules(next);
                }}
                className="w-20 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Level Thresholds & Achievements Config */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#172033] dark:text-white">
              Level Thresholds
            </h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => levelsMutation.mutate()}
              loading={levelsMutation.isPending}
            >
              <Save className="h-3.5 w-3.5" />
              Save Levels
            </Button>
          </div>
          <div className="space-y-3">
            {editableLevels.map((lvl, idx) => (
              <div
                key={lvl.slug}
                className="grid grid-cols-3 items-center gap-2 rounded-xl border border-[#E5E7EB] p-3 text-xs dark:border-slate-800"
              >
                <input
                  value={lvl.name}
                  onChange={(e) => {
                    const next = [...editableLevels];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setEditableLevels(next);
                  }}
                  className="rounded-lg border border-[#E5E7EB] px-2 py-1.5 font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  min="0"
                  value={lvl.minCredits}
                  onChange={(e) => {
                    const next = [...editableLevels];
                    next[idx] = { ...next[idx], minCredits: e.target.value };
                    setEditableLevels(next);
                  }}
                  placeholder="Min"
                  className="rounded-lg border border-[#E5E7EB] px-2 py-1.5 tabular-nums dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  min="0"
                  value={lvl.maxCredits ?? ''}
                  onChange={(e) => {
                    const next = [...editableLevels];
                    next[idx] = { ...next[idx], maxCredits: e.target.value };
                    setEditableLevels(next);
                  }}
                  placeholder="Max (empty=∞)"
                  className="rounded-lg border border-[#E5E7EB] px-2 py-1.5 tabular-nums dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Award className="h-4.5 w-4.5 text-[#D97706]" />
              Achievements Config
            </h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => achievementsMutation.mutate()}
              loading={achievementsMutation.isPending}
            >
              <Save className="h-3.5 w-3.5" />
              Save Badges
            </Button>
          </div>
          <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {editableAchievements.map((ach, idx) => (
              <div
                key={ach.key}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] p-2.5 text-xs dark:border-slate-800"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#172033] dark:text-white">{ach.name}</p>
                  <p className="truncate text-[#64748B]">{ach.description}</p>
                </div>
                <input
                  type="number"
                  min="1"
                  value={ach.criteria?.target || 1}
                  onChange={(e) => {
                    const next = [...editableAchievements];
                    next[idx] = {
                      ...next[idx],
                      criteria: { ...next[idx].criteria, target: Number(e.target.value) },
                    };
                    setEditableAchievements(next);
                  }}
                  className="w-16 rounded-lg border border-[#E5E7EB] px-2 py-1 text-right tabular-nums dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="checkbox"
                  checked={ach.isActive}
                  onChange={(e) => {
                    const next = [...editableAchievements];
                    next[idx] = { ...next[idx], isActive: e.target.checked };
                    setEditableAchievements(next);
                  }}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Platform Transaction Ledger & Suspicious Filter */}
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-[#172033] dark:text-white">
            Platform Credit Transactions
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#172033] dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={suspiciousOnly}
              onChange={(e) => {
                setSuspiciousOnly(e.target.checked);
                setTxPage(1);
              }}
            />
            Show Suspicious Transactions Only
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FC] uppercase text-[#64748B] dark:border-slate-800 dark:bg-slate-800/50">
              <tr>
                <th className="px-3 py-2.5">User</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Description</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
              {transactions.map((tx) => (
                <tr key={tx._id} className="hover:bg-[#F8F9FC] dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2.5 font-medium text-[#172033] dark:text-white">
                    {tx.userId?.fullName || 'Unknown'}
                    {tx.isSuspicious && (
                      <Badge variant="rose" className="ml-2">
                        Flagged
                      </Badge>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant="neutral">{tx.type}</Badge>
                  </td>
                  <td className="px-3 py-2.5 text-[#64748B] dark:text-slate-300">
                    {tx.description}
                  </td>
                  <td className="px-3 py-2.5 text-[#64748B] tabular-nums">
                    {formatDateTime(tx.createdAt)}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-bold tabular-nums ${
                      tx.direction === 'credit' ? 'text-[#15803D]' : 'text-rose-600'
                    }`}
                  >
                    {tx.direction === 'credit' ? '+' : '-'}
                    {tx.amount} cr
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          page={txPagination.page || 1}
          totalPages={txPagination.totalPages || 1}
          onPageChange={setTxPage}
        />
      </Card>

      {/* Referral Rewards Log */}
      <Card className="p-5">
        <h3 className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
          <Users className="h-4.5 w-4.5 text-[#4338CA]" />
          Referral Rewards Log ({referrals.length})
        </h3>
        {referrals.length === 0 ? (
          <p className="text-xs text-[#64748B]">No referred signups yet.</p>
        ) : (
          <div className="space-y-2">
            {referrals.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs dark:border-slate-800"
              >
                <span>
                  <strong>{r.referredBy?.fullName}</strong> invited{' '}
                  <strong>{r.fullName}</strong> ({r.email})
                </span>
                <div className="flex gap-2">
                  <Badge variant={r.isVerified ? 'emerald' : 'amber'}>
                    {r.isVerified ? 'Verified' : 'Unverified'}
                  </Badge>
                  <Badge variant={r.referralRewarded ? 'indigo' : 'neutral'}>
                    {r.referralRewarded ? 'Rewarded (+20 cr)' : 'Pending'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
