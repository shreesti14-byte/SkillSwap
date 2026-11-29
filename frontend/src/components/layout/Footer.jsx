import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-base font-bold text-slate-900 dark:text-white">SkillSwap</span>
            </Link>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Learn together. Grow together. A community mentorship platform connecting learners with experienced practitioners.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Discover</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/mentors" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  Explore Mentors
                </Link>
              </li>
              <li>
                <Link to="/skills" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  Browse Skills
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  Learning Resources
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Community</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/signup" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  Become a Mentor
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  Start Learning
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  Member Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Platform Rules</h4>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Mentorship on SkillSwap is open and flexible—teach what you love or learn what you need without forced reciprocal trades.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} SkillSwap. Community Skill Exchange & Mentorship.</p>
          <p>Built for collaborative professional growth.</p>
        </div>
      </div>
    </footer>
  );
};
