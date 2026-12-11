import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';

export const NotFoundPage = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const homePath = isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/';
  const homeLabel = isAuthenticated
    ? isAdmin
      ? 'Admin Dashboard'
      : 'Back to Dashboard'
    : 'Back Home';

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-3xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="animate-modal-pop w-full overflow-hidden rounded-[28px] border border-[#E5E7EB] bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="relative h-44 w-full overflow-hidden bg-[#13256B]">
          <img
            src="/images/login-workspace.jpg"
            alt="Calm sunlit study desk"
            className="animate-hero-zoom h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1B4C]/90 via-[#1C3593]/55 to-transparent" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
              <Compass className="h-6 w-6" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-200">
              404 • Route Not Found
            </span>
          </div>
        </div>

        <div className="p-8">
          <h1 className="font-display text-3xl font-bold text-[#172033] dark:text-white">
            Page not found
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#64748B] dark:text-slate-400">
            The SkillSwap page you are looking for does not exist or may have moved. Head back to
            explore active mentors and skill tracks.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={homePath}>
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4" />
                {homeLabel}
              </Button>
            </Link>
            <Link to="/mentors">
              <Button>Explore Mentors</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
