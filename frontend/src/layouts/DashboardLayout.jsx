import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  Compass,
  FolderOpen,
  GitPullRequest,
  GraduationCap,
  Handshake,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { useTheme } from '../context/ThemeContext';
import { engagementService } from '../services/skillSwapService';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { SkillSwapLogo } from '../components/brand/SkillSwapLogo';
import { MODE_LABELS } from '../utils/constants';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/mentors', label: 'Explore Mentors', icon: Compass },
      { to: '/skills', label: 'Explore Skills', icon: BookOpen },
      { to: '/communities', label: 'Subject Communities', icon: Users },
      { to: '/practice', label: 'Practice Platform', icon: GraduationCap },
    ],
  },
  {
    label: 'Mentorship',
    items: [
      { to: '/requests', label: 'Requests', icon: GitPullRequest },
      { to: '/mentorships', label: 'My Mentorships', icon: Handshake },
      { to: '/messages', label: 'Messages', icon: MessageSquare },
      { to: '/sessions', label: 'Sessions', icon: Calendar },
      { to: '/saved-mentors', label: 'Saved Mentors', icon: Bookmark },
      { to: '/resources', label: 'Resources', icon: FolderOpen },
      { to: '/reviews', label: 'Reviews', icon: Award },
    ],
  },
  {
    label: 'Credits & Rewards',
    items: [
      { to: '/wallet', label: 'My Wallet', icon: Wallet },
      { to: '/rewards', label: 'Rewards & Badges', icon: Award },
      { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/my-profile', label: 'My Profile', icon: UserCheck },
      { to: '/my-skills', label: 'My Skills', icon: Layers },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
];

const ADMIN_NAV_GROUPS = [
  {
    label: 'Administration',
    items: [
      { to: '/admin', label: 'Admin Control Center', icon: ShieldCheck },
      { to: '/mentors', label: 'Explore Mentors', icon: Compass },
      { to: '/skills', label: 'Explore Skills', icon: BookOpen },
      { to: '/my-profile', label: 'Admin Profile', icon: UserCheck },
    ],
  },
];

export const DashboardLayout = () => {
  const { user, wallet, isAdmin, logout } = useAuth();
  const { unreadCount: unreadChatCount } = useChat();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: engagementService.getNotifications,
    staleTime: 30000,
  });
  const unreadCount = notifData?.unreadCount || 0;

  const isMentorOnly = user?.mode === 'mentor';

  const visibleNavGroups = isAdmin
    ? ADMIN_NAV_GROUPS
    : NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (
            isMentorOnly &&
            (item.to === '/mentors' || item.to === '/saved-mentors' || item.to === '/practice')
          ) {
            return false;
          }
          return true;
        }),
      }));

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderNavLinks = (onNavigate) => (
    <div className="space-y-6">
      {visibleNavGroups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-500">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.to === '/notifications' && unreadCount > 0 && (
                    <span className="rounded-full bg-[#4338CA] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                  {item.to === '/messages' && unreadChatCount > 0 && (
                    <span className="rounded-full bg-[#15803D] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {unreadChatCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}

      {/* Admin shortcut only shown if needed */}
    </div>
  );

  const homeRoute = isAdmin ? '/admin' : '/dashboard';

  return (
    <div className="flex min-h-screen bg-[#F8F9FC] dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-16 items-center border-b border-[#E5E7EB] px-5 dark:border-slate-800">
          <Link to={homeRoute} className="focus-visible:outline-none">
            <SkillSwapLogo size="sm" />
          </Link>
        </div>

        <nav aria-label="Workspace sidebar" className="flex-1 overflow-y-auto px-3 py-5">
          {renderNavLinks()}
        </nav>

        <div className="border-t border-[#E5E7EB] p-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Avatar src={user?.profileImage} name={user?.fullName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                {user?.fullName}
              </p>
              <Badge variant="indigo" className="mt-0.5 text-[10px]">
                {isAdmin ? 'Administrator' : MODE_LABELS[user?.mode] || 'Member'}
              </Badge>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] py-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F8F9FC] hover:text-[#172033] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[#E5E7EB] bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5 dark:border-slate-800">
              <Link to={homeRoute} onClick={() => setSidebarOpen(false)}>
                <SkillSwapLogo size="sm" />
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8F9FC] dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              {renderNavLinks(() => setSidebarOpen(false))}
            </div>
            <div className="border-t border-[#E5E7EB] p-4 dark:border-slate-800">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] py-2 text-sm font-medium text-[#172033] dark:border-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-slate-800 dark:bg-slate-950 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-xl p-2 text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link
              to={isAdmin ? '/admin' : isMentorOnly ? '/requests' : '/mentors'}
              className="hidden text-sm font-medium text-[#64748B] hover:text-[#4338CA] dark:text-slate-400 sm:inline-block"
            >
              {isAdmin ? 'Admin Control Center' : isMentorOnly ? 'Learner Requests' : 'Find a Mentor'}
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            {!isAdmin && (
              <Link
                to="/wallet"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#4338CA] tabular-nums transition-colors hover:bg-[#E0E7FF] dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300"
                title="Available SkillSwap Credits"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>{wallet?.balance ?? 0} cr</span>
              </Link>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-xl p-2 text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {!isAdmin && (
              <Link
                to="/messages"
                className="relative rounded-xl p-2 text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Messages"
                title="Mentor-Learner Messages"
              >
                <MessageSquare className="h-4.5 w-4.5" />
                {unreadChatCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#15803D] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadChatCount > 9 ? '9+' : unreadChatCount}
                  </span>
                )}
              </Link>
            )}

            <Link
              to="/notifications"
              className="relative rounded-xl p-2 text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label="Notifications"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#4338CA] px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/my-profile"
              className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] px-2.5 py-1.5 transition-colors hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-900"
            >
              <Avatar src={user?.profileImage} name={user?.fullName} size="xs" />
              <span className="hidden text-sm font-medium text-[#172033] dark:text-slate-200 sm:inline">
                {user?.fullName}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 pt-6 pb-24 sm:px-6 sm:pb-20 lg:px-8">
          <div key={location.pathname} className="animate-page-enter mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
