import { Link } from 'react-router-dom';
import { SkillSwapLogo } from '../brand/SkillSwapLogo';

export const Footer = () => {
  return (
    <footer className="border-t border-[#E5E7EB] bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-flex">
              <SkillSwapLogo size="sm" showTagline />
            </Link>
            <p className="text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
              A community mentorship and skill-sharing platform built around transparent matching,
              structured goals, and earned community credits.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#172033] dark:text-white">Discover</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <Link to="/mentors" className="hover:text-[#4338CA] dark:hover:text-indigo-400">
                  Explore Mentors
                </Link>
              </li>
              <li>
                <Link to="/skills" className="hover:text-[#4338CA] dark:hover:text-indigo-400">
                  Browse Skills
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#4338CA] dark:hover:text-indigo-400">
                  About SkillSwap
                </Link>
              </li>
              <li>
                <Link to="/faqs" className="hover:text-[#4338CA] dark:hover:text-indigo-400">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#172033] dark:text-white">Community</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <Link to="/signup" className="hover:text-[#4338CA] dark:hover:text-indigo-400">
                  Become a Mentor
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-[#4338CA] dark:hover:text-indigo-400">
                  Start Learning
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#4338CA] dark:hover:text-indigo-400">
                  Member Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#172033] dark:text-white">Mentorship Model</h4>
            <p className="mt-3 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
              Teach what you know, learn what you need, or do both—without forced reciprocal
              trades. Community credits reward contribution and reliability.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6 text-xs text-[#64748B] dark:border-slate-800 dark:text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} SkillSwap. Learn together. Grow together.</p>
          <p>Community Skill Exchange &amp; Professional Mentorship</p>
        </div>
      </div>
    </footer>
  );
};
