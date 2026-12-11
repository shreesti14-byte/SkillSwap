import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SkillSwapMark } from '../components/brand/SkillSwapLogo';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';

const FullPageLoader = () => {
  const [slowLoad, setSlowLoad] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlowLoad(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FC] p-6 dark:bg-slate-950"
    >
      <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-[#E5E7EB] bg-white px-8 py-10 text-center shadow-[0_14px_40px_rgba(23,32,51,0.06)] dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span
            className="absolute inset-0 animate-ping rounded-2xl bg-[#4338CA]/15"
            aria-hidden="true"
          />
          <div className="relative rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-[#E5E7EB] dark:bg-slate-950 dark:ring-slate-800">
            <SkillSwapMark size={48} variant="color" />
          </div>
        </div>

        <p className="mt-5 font-display text-xl font-extrabold tracking-tight text-[#172033] dark:text-white">
          Skill<span className="text-[#4338CA] dark:text-indigo-400">Swap</span>
        </p>

        <div className="mt-2.5 flex items-center gap-2 text-sm font-medium text-[#64748B] dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-[#4338CA] dark:text-indigo-400" />
          <span>
            {slowLoad
              ? 'Connecting to server & syncing profile...'
              : 'Loading your workspace...'}
          </span>
        </div>

        <div className="mt-6 h-1.5 w-44 overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
          <div className="animate-splash-bar h-full w-full rounded-full bg-gradient-to-r from-[#1C3593] via-[#4338CA] to-[#6366F1]" />
        </div>
      </div>
    </div>
  );
};

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children || <Outlet />;
};

export const AdminRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  return children || <Outlet />;
};

export const GuestOnlyRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />;
  }
  return children || <Outlet />;
};

export const UserDashboardGate = ({ children }) => {
  const { isAdmin } = useAuth();
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }
  return children;
};

export const AdaptiveLayout = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  return isAuthenticated ? <DashboardLayout /> : <PublicLayout />;
};
