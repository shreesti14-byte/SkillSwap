import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../../components/common/Button';

export const NotFoundPage = () => {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400">
        <Compass className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl font-bold text-[#172033] dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#64748B] dark:text-slate-400">
        The SkillSwap page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back Home
          </Button>
        </Link>
        <Link to="/mentors">
          <Button>Explore Mentors</Button>
        </Link>
      </div>
    </div>
  );
};
