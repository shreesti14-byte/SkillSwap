import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  Ban,
  Calendar,
  CheckCircle2,
  GitPullRequest,
  Handshake,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import {
  EXPERIENCE_LEVELS,
  formatDate,
  formatDateTime,
  MODE_LABELS,
  STATUS_COLORS,
  USER_MODES,
} from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Input, Select } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const addUserSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  mode: z.enum(['mentor', 'learner', 'both']).default('mentor'),
  headline: z.string().max(140).optional().default(''),
  professionOrEducation: z.string().max(150).optional().default(''),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).default('expert'),
  yearsOfExperience: z.coerce.number().min(0).max(60).default(2),
});

export const AdminDashboardPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('overview'); // 'overview' | 'users' | 'work' | 'problems'
  const [userFilter, setUserFilter] = useState('all'); // 'all' | 'mentor' | 'learner' | 'both' | 'suspended'
  const [userSearch, setUserSearch] = useState('');
  const [workSubTab, setWorkSubTab] = useState('mentorships'); // 'mentorships' | 'sessions' | 'requests'
  const [reportFilter, setReportFilter] = useState('all'); // 'all' | 'open' | 'resolved' | 'dismissed'
  const [reportNotes, setReportNotes] = useState({});

  const [addUserOpen, setAddUserOpen] = useState(false);
  const [confirmUserStatus, setConfirmUserStatus] = useState(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);

  const { data: dashData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users', userSearch, userFilter],
    queryFn: () => {
      const params = { search: userSearch };
      if (userFilter === 'suspended') params.status = 'suspended';
      else if (userFilter !== 'all') params.mode = userFilter;
      return adminService.getUsers(params);
    },
    enabled: tab === 'users',
  });

  const { data: activityData, isLoading: activityLoading } = useQuery({
    queryKey: ['admin-activity'],
    queryFn: adminService.getActivity,
    enabled: tab === 'work' || tab === 'overview',
  });

  const { data: reportsData, isLoading: reportsLoading } = useQuery({
    queryKey: ['admin-reports', reportFilter],
    queryFn: () =>
      adminService.getReports(reportFilter === 'all' ? {} : { status: reportFilter }),
    enabled: tab === 'problems' || tab === 'overview',
  });

  const addForm = useForm({
    resolver: zodResolver(addUserSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      mode: 'mentor',
      headline: '',
      professionOrEducation: '',
      experienceLevel: 'expert',
      yearsOfExperience: 3,
    },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    queryClient.invalidateQueries({ queryKey: ['admin-activity'] });
    queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
  };

  const createUserMutation = useMutation({
    mutationFn: (vals) => adminService.createUser(vals),
    onSuccess: (res) => {
      invalidateAll();
      toast.success(res.message || 'Account created!');
      setAddUserOpen(false);
      addForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const userStatusMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.updateUserStatus(id, status),
    onSuccess: (res) => {
      invalidateAll();
      setConfirmUserStatus(null);
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const userModeMutation = useMutation({
    mutationFn: ({ id, mode }) => adminService.updateUserMode(id, mode),
    onSuccess: (res) => {
      invalidateAll();
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id) => adminService.deleteUser(id),
    onSuccess: (res) => {
      invalidateAll();
      setConfirmDeleteUser(null);
      toast.success(res.message || 'Account removed.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const resolveMentorshipMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.resolveMentorship(id, status),
    onSuccess: (res) => {
      invalidateAll();
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const resolveSessionMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.resolveSession(id, status),
    onSuccess: (res) => {
      invalidateAll();
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reportMutation = useMutation({
    mutationFn: ({ id, status, adminNotes }) =>
      adminService.updateReport(id, { status, adminNotes }),
    onSuccess: () => {
      invalidateAll();
      toast.success('Problem status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const stats = dashData?.stats || {};
  const recentRequests = dashData?.recentRequests || [];
  const allUsers = useMemo(
    () => (usersData?.users || []).filter((u) => u.role !== 'admin'),
    [usersData]
  );
  const mentorships = activityData?.mentorships || [];
  const sessions = activityData?.sessions || [];
  const requests = activityData?.requests || [];
  const reports = reportsData?.reports || [];
  const openReportsList = useMemo(
    () => reports.filter((r) => r.status === 'open'),
    [reports]
  );

  if (isLoading) return <CardSkeleton count={4} />;
  if (isError) return <ErrorState description={getErrorMessage(error)} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        livePulse
        image="/images/resources-library.jpg"
        imageAlt="Platform administration workspace"
        eyebrow="Admin Control Center"
        title="Platform Control & Issue Resolution"
        subtitle="Manage mentors and learners, monitor all active mentorships and sessions, and resolve any reported issues directly."
        rightContent={
          <Button
            variant="hero"
            onClick={() => {
              addForm.reset({
                fullName: '',
                email: '',
                password: '',
                mode: 'mentor',
                headline: '',
                professionOrEducation: '',
                experienceLevel: 'expert',
                yearsOfExperience: 3,
              });
              setAddUserOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" />
            Add Mentor / Learner
          </Button>
        }
      />

      {/* Focused Admin Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'users', label: `Mentors & Learners (${Math.max(0, (stats.totalUsers || 1) - 1)})` },
          {
            id: 'work',
            label: `Work & Activity (${(stats.activeMentorships || 0) + (stats.totalSessions || 0)})`,
          },
          { id: 'problems', label: `Problems & Reports (${stats.openReports || 0} open)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#4338CA] text-white'
                : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="p-5">
              <p className="text-xs font-medium text-[#64748B]">Active Mentors</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
                {stats.totalMentors || 0}
              </p>
              <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                {stats.bothMode || 0} dual role
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-[#64748B]">Active Learners</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
                {stats.totalLearners || 0}
              </p>
              <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                {stats.learnersOnly || 0} learner-only
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-[#64748B]">Mentorships &amp; Sessions</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#4338CA] tabular-nums">
                {stats.activeMentorships || 0} / {stats.totalSessions || 0}
              </p>
              <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                {stats.completedMentorships || 0} completed
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-[#64748B]">Open Problems</p>
              <p className="mt-1 font-display text-2xl font-bold text-rose-600 tabular-nums">
                {stats.openReports || 0}
              </p>
              <button
                type="button"
                onClick={() => setTab('problems')}
                className="mt-1 cursor-pointer text-xs font-semibold text-[#4338CA] hover:underline"
              >
                Resolve issues →
              </button>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-[#64748B]">Blocked Accounts</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
                {stats.suspendedUsers || 0}
              </p>
              <button
                type="button"
                onClick={() => {
                  setUserFilter('suspended');
                  setTab('users');
                }}
                className="mt-1 cursor-pointer text-xs font-semibold text-[#4338CA] hover:underline"
              >
                Manage accounts →
              </button>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Open Problems Snapshot */}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                  <ShieldAlert className="h-4.5 w-4.5 text-rose-600" />
                  Open Problems &amp; Reports ({openReportsList.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('problems')}
                  className="cursor-pointer text-xs font-semibold text-[#4338CA] hover:underline"
                >
                  View all
                </button>
              </div>
              {openReportsList.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No open problems reported right now. Everything is running smoothly.
                </p>
              ) : (
                <div className="space-y-3">
                  {openReportsList.slice(0, 4).map((rep) => (
                    <div
                      key={rep._id}
                      className="rounded-xl border border-[#E5E7EB] p-3.5 text-xs dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#172033] dark:text-white">
                          {rep.reportedUser?.fullName} ({rep.reason})
                        </span>
                        <Badge variant="rose">open</Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[#64748B] dark:text-slate-300">
                        {rep.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            reportMutation.mutate({
                              id: rep._id,
                              status: 'resolved',
                              adminNotes: 'Resolved by administrator.',
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                          Resolve
                        </Button>
                        {rep.reportedUser?._id && rep.reportedUser?.status !== 'suspended' && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              setConfirmUserStatus({
                                user: rep.reportedUser,
                                nextStatus: 'suspended',
                              })
                            }
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Block User
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Mentorship Work */}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                  <Activity className="h-4.5 w-4.5 text-[#4338CA]" />
                  Recent Mentorship Activity
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('work')}
                  className="cursor-pointer text-xs font-semibold text-[#4338CA] hover:underline"
                >
                  Inspect work
                </button>
              </div>
              {recentRequests.length === 0 ? (
                <p className="text-sm text-[#64748B]">No recent mentorship requests yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {recentRequests.slice(0, 6).map((req) => (
                    <div
                      key={req._id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-xs dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#172033] dark:text-white">
                          {req.sender?.fullName} → {req.receiver?.fullName}
                        </p>
                        <p className="truncate text-[#64748B]">
                          {req.skillName} • {formatDate(req.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          STATUS_COLORS[req.status]
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* 2. MENTORS & LEARNERS CONTROL TAB */}
      {tab === 'users' && (
        <div className="space-y-4">
          <Card className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'mentor', label: 'Mentors' },
                { id: 'learner', label: 'Learners' },
                { id: 'both', label: 'Both' },
                { id: 'suspended', label: 'Blocked' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    userFilter === f.id
                      ? 'bg-[#4338CA] text-white'
                      : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs text-[#172033] placeholder-[#64748B] focus:border-[#4338CA] focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <Button size="sm" onClick={() => setAddUserOpen(true)}>
                <UserPlus className="h-4 w-4" />
                Add Mentor / Learner
              </Button>
            </div>
          </Card>

          {usersLoading ? (
            <CardSkeleton count={4} />
          ) : allUsers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No matching accounts"
              description="Try adjusting your search or filter, or add a new mentor or learner."
            />
          ) : (
            <div className="space-y-3">
              {allUsers.map((u) => (
                <Card key={u._id} className="p-4">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={u.profileImage} name={u.fullName} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/profile/${u._id}`}
                            className="font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                          >
                            {u.fullName}
                          </Link>
                          <Badge variant={u.status === 'active' ? 'emerald' : 'rose'}>
                            {u.status === 'active' ? 'Active' : 'Blocked'}
                          </Badge>
                          <Badge variant="indigo">{MODE_LABELS[u.mode] || u.mode}</Badge>
                        </div>
                        <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                          {u.email}
                          {u.headline ? ` • ${u.headline}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Change role for ${u.fullName}`}
                        value={u.mode}
                        disabled={userModeMutation.isPending}
                        onChange={(e) =>
                          userModeMutation.mutate({ id: u._id, mode: e.target.value })
                        }
                        className="h-8 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#172033] focus:border-[#4338CA] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value="mentor">Mentor</option>
                        <option value="learner">Learner</option>
                        <option value="both">Both</option>
                      </select>

                      <Button
                        size="sm"
                        variant={u.status === 'active' ? 'outline' : 'secondary'}
                        onClick={() =>
                          setConfirmUserStatus({
                            user: u,
                            nextStatus: u.status === 'active' ? 'suspended' : 'active',
                          })
                        }
                      >
                        <Ban className="h-3.5 w-3.5" />
                        {u.status === 'active' ? 'Block' : 'Unblock'}
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove ${u.fullName}`}
                        onClick={() => setConfirmDeleteUser(u)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. WORK & ACTIVITY TAB */}
      {tab === 'work' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'mentorships', label: `Mentorships (${mentorships.length})`, icon: Handshake },
              { id: 'sessions', label: `Sessions (${sessions.length})`, icon: Calendar },
              { id: 'requests', label: `Requests (${requests.length})`, icon: GitPullRequest },
            ].map((sub) => {
              const Icon = sub.icon;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setWorkSubTab(sub.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    workSubTab === sub.id
                      ? 'bg-[#1C3593] text-white'
                      : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {sub.label}
                </button>
              );
            })}
          </div>

          {activityLoading ? (
            <CardSkeleton count={4} />
          ) : workSubTab === 'mentorships' ? (
            mentorships.length === 0 ? (
              <EmptyState icon={Handshake} title="No mentorships yet" />
            ) : (
              <div className="space-y-3">
                {mentorships.map((m) => (
                  <Card key={m._id} className="p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#172033] dark:text-white">
                            {m.skillName}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              STATUS_COLORS[m.status]
                            }`}
                          >
                            {m.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                          Mentor: <span className="font-medium">{m.mentor?.fullName}</span> •
                          Learner: <span className="font-medium">{m.learner?.fullName}</span> •
                          Started {formatDate(m.startedAt || m.createdAt)}
                        </p>
                      </div>
                      {m.status === 'Active' && (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={resolveMentorshipMutation.isPending}
                            onClick={() =>
                              resolveMentorshipMutation.mutate({ id: m._id, status: 'Completed' })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Completed
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={resolveMentorshipMutation.isPending}
                            onClick={() =>
                              resolveMentorshipMutation.mutate({ id: m._id, status: 'Cancelled' })
                            }
                          >
                            <X className="h-3.5 w-3.5 text-rose-600" />
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )
          ) : workSubTab === 'sessions' ? (
            sessions.length === 0 ? (
              <EmptyState icon={Calendar} title="No sessions scheduled yet" />
            ) : (
              <div className="space-y-3">
                {sessions.map((s) => (
                  <Card key={s._id} className="p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#172033] dark:text-white">
                            {s.title}
                          </span>
                          <Badge variant="indigo">
                            {s.mentorship?.skillName || s.skillName || 'Session'}
                          </Badge>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              STATUS_COLORS[s.status]
                            }`}
                          >
                            {s.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                          Mentor: <span className="font-medium">{s.mentor?.fullName}</span> •
                          Learner:{' '}
                          <span className="font-medium">
                            {s.learner?.fullName || (s.isOpenSlot ? 'Open Slot' : '—')}
                          </span>{' '}
                          • {formatDateTime(s.scheduledDate)} ({s.durationMinutes}m)
                        </p>
                      </div>
                      {['Scheduled', 'Rescheduled'].includes(s.status) && (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={resolveSessionMutation.isPending}
                            onClick={() =>
                              resolveSessionMutation.mutate({ id: s._id, status: 'Completed' })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Complete
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={resolveSessionMutation.isPending}
                            onClick={() =>
                              resolveSessionMutation.mutate({ id: s._id, status: 'Cancelled' })
                            }
                          >
                            <X className="h-3.5 w-3.5 text-rose-600" />
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )
          ) : requests.length === 0 ? (
            <EmptyState icon={GitPullRequest} title="No mentorship requests yet" />
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <Card key={r._id} className="p-4">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-semibold text-[#172033] dark:text-white">
                        {r.sender?.fullName} → {r.receiver?.fullName} ({r.skillName})
                      </p>
                      <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                        {r.learningObjective} • {formatDate(r.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`w-fit rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_COLORS[r.status]
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. PROBLEMS & REPORTS TAB */}
      {tab === 'problems' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Problems' },
              { id: 'open', label: 'Open' },
              { id: 'resolved', label: 'Resolved' },
              { id: 'dismissed', label: 'Dismissed' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReportFilter(f.id)}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  reportFilter === f.id
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {reportsLoading ? (
            <CardSkeleton count={3} />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No problems or reports found"
              description="User reports and flagged issues will appear here for resolution."
            />
          ) : (
            <div className="space-y-4">
              {reports.map((rep) => (
                <Card key={rep._id} className="p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={rep.status === 'open' ? 'rose' : 'neutral'}>
                          {rep.status}
                        </Badge>
                        <Badge variant="amber">{rep.reason}</Badge>
                        <span className="text-xs text-[#64748B]">{formatDate(rep.createdAt)}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#172033] dark:text-white">
                        Reported User: {rep.reportedUser?.fullName} ({rep.reportedUser?.email})
                        {rep.reportedUser?.status === 'suspended' && (
                          <span className="ml-2 text-xs font-semibold text-rose-600">
                            • Currently Blocked
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Reported by: {rep.reporter?.fullName} ({rep.reporter?.email})
                      </p>
                      <p className="text-sm text-[#172033] dark:text-slate-300">
                        {rep.description}
                      </p>
                      {rep.adminNotes && rep.status !== 'open' && (
                        <p className="text-xs font-medium text-[#15803D] dark:text-emerald-400">
                          Resolution note: {rep.adminNotes}
                        </p>
                      )}

                      {rep.status === 'open' && (
                        <div className="pt-2">
                          <Input
                            placeholder="Write resolution notes (optional)..."
                            value={reportNotes[rep._id] || ''}
                            onChange={(e) =>
                              setReportNotes((prev) => ({ ...prev, [rep._id]: e.target.value }))
                            }
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {rep.status === 'open' && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              reportMutation.mutate({
                                id: rep._id,
                                status: 'resolved',
                                adminNotes: reportNotes[rep._id] || 'Resolved by admin.',
                              })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Resolve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              reportMutation.mutate({
                                id: rep._id,
                                status: 'dismissed',
                                adminNotes: reportNotes[rep._id] || 'Dismissed after review.',
                              })
                            }
                          >
                            Dismiss
                          </Button>
                        </>
                      )}

                      {rep.reportedUser?._id && (
                        <Button
                          size="sm"
                          variant={rep.reportedUser.status === 'active' ? 'danger' : 'outline'}
                          onClick={() =>
                            setConfirmUserStatus({
                              user: rep.reportedUser,
                              nextStatus:
                                rep.reportedUser.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {rep.reportedUser.status === 'active' ? 'Block User' : 'Unblock User'}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Mentor / Learner Modal */}
      <Modal
        isOpen={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        title="Add New Mentor or Learner"
        subtitle="Create a verified account directly from the Admin Control Center."
        size="lg"
      >
        <form
          onSubmit={addForm.handleSubmit((vals) => createUserMutation.mutate(vals))}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              required
              placeholder="e.g. Rohan Verma"
              error={addForm.formState.errors.fullName?.message}
              {...addForm.register('fullName')}
            />
            <Input
              label="Email address"
              type="email"
              required
              placeholder="rohan@example.com"
              error={addForm.formState.errors.email?.message}
              {...addForm.register('email')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Initial password"
              type="password"
              required
              placeholder="At least 6 characters"
              error={addForm.formState.errors.password?.message}
              {...addForm.register('password')}
            />
            <Select label="Role" required {...addForm.register('mode')}>
              {USER_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Headline / Specialty (optional)"
              placeholder="e.g. Senior React & System Design Mentor"
              {...addForm.register('headline')}
            />
            <Input
              label="Profession / Title (optional)"
              placeholder="e.g. Staff Software Engineer"
              {...addForm.register('professionOrEducation')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Experience Level" {...addForm.register('experienceLevel')}>
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
            <Input
              label="Years of Experience"
              type="number"
              min="0"
              max="60"
              {...addForm.register('yearsOfExperience')}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddUserOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createUserMutation.isPending}>
              <UserPlus className="h-4 w-4" />
              Create Account
            </Button>
          </div>
        </form>
      </Modal>

      {/* Block / Unblock Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(confirmUserStatus)}
        onClose={() => setConfirmUserStatus(null)}
        onConfirm={() =>
          userStatusMutation.mutate({
            id: confirmUserStatus.user._id,
            status: confirmUserStatus.nextStatus,
          })
        }
        loading={userStatusMutation.isPending}
        title={
          confirmUserStatus?.nextStatus === 'suspended'
            ? `Block ${confirmUserStatus?.user?.fullName}?`
            : `Unblock ${confirmUserStatus?.user?.fullName}?`
        }
        description={
          confirmUserStatus?.nextStatus === 'suspended'
            ? 'Blocked users cannot log in or appear in mentor discovery until unblocked.'
            : 'Restores full platform access for this user.'
        }
        confirmLabel={confirmUserStatus?.nextStatus === 'suspended' ? 'Block Account' : 'Unblock'}
        variant={confirmUserStatus?.nextStatus === 'suspended' ? 'danger' : 'primary'}
      />

      {/* Remove / Delete User Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(confirmDeleteUser)}
        onClose={() => setConfirmDeleteUser(null)}
        onConfirm={() => deleteUserMutation.mutate(confirmDeleteUser._id)}
        loading={deleteUserMutation.isPending}
        title={`Remove ${confirmDeleteUser?.fullName}?`}
        description="This permanently removes this user account and their listed skills from SkillSwap."
        confirmLabel="Remove Account"
        variant="danger"
      />
    </div>
  );
};
