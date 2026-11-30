import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Ban,
  CheckCircle2,
  FolderKanban,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useToast } from '../../context/ToastContext';
import { adminService, engagementService, skillService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, MODE_LABELS, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Input } from '../../components/common/FormControls';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';
import { AdminCreditsTab } from '../../components/admin/AdminCreditsTab';

export const AdminDashboardPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('overview');
  const [userSearch, setUserSearch] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmUserStatus, setConfirmUserStatus] = useState(null);

  const { data: dashData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users', userSearch],
    queryFn: () => adminService.getUsers({ search: userSearch }),
    enabled: tab === 'users',
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => skillService.getCategories({ includeInactive: 'true' }),
    enabled: tab === 'categories',
  });

  const { data: reportsData } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => adminService.getReports(),
    enabled: tab === 'reports',
  });

  const { data: resourcesData } = useQuery({
    queryKey: ['admin-resources'],
    queryFn: () => engagementService.getResources(),
    enabled: tab === 'moderation',
  });

  const invalidateAdmin = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    queryClient.invalidateQueries({ queryKey: ['admin-resources'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const userStatusMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.updateUserStatus(id, status),
    onSuccess: (res) => {
      invalidateAdmin();
      setConfirmUserStatus(null);
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      skillService.createCategory({
        name: newCategoryName.trim(),
        description: newCategoryDesc.trim(),
      }),
    onSuccess: () => {
      invalidateAdmin();
      setNewCategoryName('');
      setNewCategoryDesc('');
      toast.success('Skill category added.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggleCategoryMutation = useMutation({
    mutationFn: ({ id, isActive }) => skillService.updateCategory(id, { isActive }),
    onSuccess: () => {
      invalidateAdmin();
      toast.success('Category updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id) => skillService.deleteCategory(id),
    onSuccess: () => {
      invalidateAdmin();
      toast.success('Category deleted.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reportMutation = useMutation({
    mutationFn: ({ id, status, adminNotes }) =>
      adminService.updateReport(id, { status, adminNotes }),
    onSuccess: () => {
      invalidateAdmin();
      toast.success('Report status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const removeContentMutation = useMutation({
    mutationFn: ({ type, id }) => adminService.removeContent(type, id),
    onSuccess: () => {
      invalidateAdmin();
      setConfirmDelete(null);
      toast.success('Inappropriate content removed.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (isLoading) return <CardSkeleton count={4} />;
  if (isError) return <ErrorState description={getErrorMessage(error)} onRetry={refetch} />;

  const stats = dashData?.stats || {};
  const categoryBreakdown = dashData?.categoryBreakdown || [];
  const recentRequests = dashData?.recentRequests || [];

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="indigo" className="mb-2">
          Admin Console
        </Badge>
        <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
          Platform Administration &amp; Moderation
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Monitor community growth, manage users and categories, and review reports and reward
          controls.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'credits', label: 'Credits & Rewards' },
          { id: 'users', label: 'Users' },
          { id: 'categories', label: 'Skill Categories' },
          { id: 'reports', label: `Reported Accounts (${stats.openReports || 0} open)` },
          { id: 'moderation', label: 'Content Moderation' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              tab === t.id
                ? 'bg-[#4338CA] text-white'
                : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Total Users',
                value: stats.totalUsers,
                icon: Users,
                sub: `${stats.suspendedUsers || 0} suspended`,
              },
              {
                label: 'Mentors / Learners',
                value: `${stats.totalMentors} / ${stats.totalLearners}`,
                icon: Activity,
                sub: `${stats.bothMode || 0} in Both mode`,
              },
              {
                label: 'Active Mentorships',
                value: stats.activeMentorships,
                icon: CheckCircle2,
                sub: `${stats.completedMentorships} completed`,
              },
              {
                label: 'Pending Requests / Reports',
                value: `${stats.pendingRequests} / ${stats.openReports}`,
                icon: ShieldAlert,
                sub: `${stats.totalSessions} total sessions`,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label} className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#64748B]">{item.label}</span>
                    <Icon className="h-4.5 w-4.5 text-[#4338CA]" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
                    {item.value ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] tabular-nums">{item.sub}</p>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-4 font-display text-base font-semibold text-[#172033] dark:text-white">
                Skills Distribution by Category
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBreakdown} margin={{ bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      angle={-18}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#4338CA" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-4 font-display text-base font-semibold text-[#172033] dark:text-white">
                Recent Platform Request Activity
              </h2>
              <div className="space-y-2.5">
                {recentRequests.map((r) => (
                  <div
                    key={r._id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3 text-xs dark:border-slate-800"
                  >
                    <div>
                      <p className="font-semibold text-[#172033] dark:text-white">
                        {r.sender?.fullName} → {r.receiver?.fullName}
                      </p>
                      <p className="text-[#64748B] tabular-nums">
                        {r.skillName} • {formatDate(r.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-medium ${
                        STATUS_COLORS[r.status]
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {tab === 'users' && (
        <div className="space-y-4">
          <Card className="p-4">
            <Input
              aria-label="Search users"
              placeholder="Search users by name, email, or headline..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </Card>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FC] text-xs uppercase text-[#64748B] dark:border-slate-800 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                {(usersData?.users || []).map((u) => (
                  <tr key={u._id} className="hover:bg-[#F8F9FC] dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={u.profileImage} name={u.fullName} size="sm" />
                        <div>
                          <p className="font-semibold text-[#172033] dark:text-white">
                            {u.fullName}
                          </p>
                          <p className="text-xs text-[#64748B]">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">{MODE_LABELS[u.mode]}</td>
                    <td className="px-4 py-3">
                      <Badge variant={u.role === 'admin' ? 'indigo' : 'neutral'}>{u.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.status === 'active' ? 'emerald' : 'rose'}>
                        {u.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== 'admin' && (
                        <Button
                          size="sm"
                          variant={u.status === 'active' ? 'danger' : 'outline'}
                          onClick={() =>
                            setConfirmUserStatus({
                              id: u._id,
                              fullName: u.fullName,
                              nextStatus: u.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-[#172033] dark:text-white">
              Add New Skill Category
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Category name (e.g. Cybersecurity)"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <Input
                placeholder="Short description"
                value={newCategoryDesc}
                onChange={(e) => setNewCategoryDesc(e.target.value)}
              />
              <Button
                onClick={() => createCategoryMutation.mutate()}
                disabled={!newCategoryName.trim()}
                loading={createCategoryMutation.isPending}
              >
                <Plus className="h-4 w-4" />
                Add Category
              </Button>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(categoriesData?.categories || []).map((cat) => (
              <Card key={cat._id} className="flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#172033] dark:text-white">{cat.name}</h3>
                    <Badge variant={cat.isActive ? 'emerald' : 'neutral'}>
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">{cat.description}</p>
                  <p className="mt-2 text-xs font-medium text-[#4338CA] tabular-nums">
                    {cat.skillCount || 0} skill(s) linked
                  </p>
                </div>
                <div className="mt-4 flex gap-2 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toggleCategoryMutation.mutate({ id: cat._id, isActive: !cat.isActive })
                    }
                  >
                    {cat.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  {(!cat.skillCount || cat.skillCount === 0) && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete ${cat.name}`}
                      onClick={() => deleteCategoryMutation.mutate(cat._id)}
                    >
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* REPORTS TAB */}
      {tab === 'reports' && (
        <div className="space-y-4">
          {(reportsData?.reports || []).length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              illustration="default"
              title="No reports submitted"
              description="Reported accounts will appear here for triage."
            />
          ) : (
            (reportsData?.reports || []).map((rep) => (
              <Card key={rep._id} className="p-5">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#172033] dark:text-white">
                        Reported: {rep.reportedUser?.fullName} ({rep.reportedUser?.email})
                      </span>
                      <Badge variant="neutral">{rep.reason}</Badge>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_COLORS[rep.status]
                        }`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                      Submitted by {rep.reporter?.fullName} • {formatDate(rep.createdAt)}
                    </p>
                    <p className="mt-2 text-sm text-[#172033] dark:text-slate-300">
                      {rep.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        reportMutation.mutate({
                          id: rep._id,
                          status: 'resolved',
                          adminNotes: 'Reviewed and resolved by admin.',
                        })
                      }
                    >
                      Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        reportMutation.mutate({
                          id: rep._id,
                          status: 'dismissed',
                          adminNotes: 'No policy violation found.',
                        })
                      }
                    >
                      Dismiss
                    </Button>
                    {rep.reportedUser?.status === 'active' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          setConfirmUserStatus({
                            id: rep.reportedUser._id,
                            fullName: rep.reportedUser.fullName,
                            nextStatus: 'suspended',
                          })
                        }
                      >
                        Suspend User
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* MODERATION TAB */}
      {tab === 'moderation' && (
        <div className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Review shared learning resources and remove inappropriate or spam entries.
          </p>
          {(resourcesData?.resources || []).length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              illustration="default"
              title="No resources to moderate"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(resourcesData?.resources || []).map((res) => (
                <Card key={res._id} className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <Badge variant="indigo">{res.relatedSkill}</Badge>
                    <h3 className="mt-2 font-semibold text-[#172033] dark:text-white">
                      {res.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                      Shared by {res.uploadedBy?.fullName} • {formatDate(res.createdAt)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      setConfirmDelete({ type: 'resource', id: res._id, title: res.title })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREDITS & REWARDS TAB */}
      {tab === 'credits' && <AdminCreditsTab />}

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() =>
          removeContentMutation.mutate({ type: confirmDelete.type, id: confirmDelete.id })
        }
        loading={removeContentMutation.isPending}
        title="Remove content?"
        description={`Permanently remove "${confirmDelete?.title}" from SkillSwap?`}
        confirmLabel="Remove Content"
      />

      <ConfirmDialog
        isOpen={Boolean(confirmUserStatus)}
        onClose={() => setConfirmUserStatus(null)}
        onConfirm={() =>
          userStatusMutation.mutate({
            id: confirmUserStatus.id,
            status: confirmUserStatus.nextStatus,
          })
        }
        loading={userStatusMutation.isPending}
        variant={confirmUserStatus?.nextStatus === 'suspended' ? 'danger' : 'primary'}
        title={
          confirmUserStatus?.nextStatus === 'suspended'
            ? `Suspend ${confirmUserStatus?.fullName}?`
            : `Reactivate ${confirmUserStatus?.fullName}?`
        }
        description={
          confirmUserStatus?.nextStatus === 'suspended'
            ? 'Suspended accounts lose access to mentorship bookings and public mentor listings.'
            : 'Restores full community mentorship and wallet access for this member.'
        }
        confirmLabel={confirmUserStatus?.nextStatus === 'suspended' ? 'Suspend Account' : 'Activate Account'}
      />
    </div>
  );
};
