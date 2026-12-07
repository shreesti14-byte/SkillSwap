import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Compass,
  HelpCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';

const FAQ_CATEGORIES = [
  'All',
  'Getting Started',
  'Credits & Wallet',
  'Mentorships & Sessions',
  'Trust & Safety',
];

const FAQ_ITEMS = [
  {
    category: 'Getting Started',
    q: 'What is SkillSwap and how does it work?',
    a: 'SkillSwap is a community mentorship and skill-exchange platform that connects learners directly with experienced practitioners. Instead of forcing awkward 1:1 skill barter, members use community credits to book 1:1 sessions, track structured milestones, and share verified reviews.',
  },
  {
    category: 'Getting Started',
    q: 'Do I have to teach a skill before I can start learning?',
    a: 'No. Every new account automatically receives 100 starting community credits on signup. You can browse mentors and request a mentorship immediately with zero forced reciprocal trades. Whenever you are ready to teach, you can earn additional credits.',
  },
  {
    category: 'Getting Started',
    q: 'Can I switch between Learner, Mentor, or Both later?',
    a: 'Yes. You can start as a Learner, Mentor, or Dual Contributor (Both) and update your mode, skills to teach or learn, and weekly availability anytime from your dashboard and profile settings.',
  },
  {
    category: 'Getting Started',
    q: 'How do I find the right mentor for my goals?',
    a: 'Use the Explore Mentors page to filter by skill category, proficiency level, preferred day or time slot, and minimum rating—or browse Explore Skills to jump straight into a topic and view practitioners teaching it.',
  },
  {
    category: 'Credits & Wallet',
    q: 'How are community credits calculated and held during a session?',
    a: 'Each 1:1 session has a transparent credit cost based on session duration. When a learner confirms a session booking, those credits are held safely in escrow and transferred to the mentor only once the session is marked completed.',
  },
  {
    category: 'Credits & Wallet',
    q: 'What happens to my credits if a scheduled session is cancelled?',
    a: 'If a session is cancelled before completion, the escrowed credits are refunded directly back to the learner’s wallet with a clear record in the wallet transaction history.',
  },
  {
    category: 'Credits & Wallet',
    q: 'How can I earn more credits on SkillSwap?',
    a: 'You earn credits by mentoring 1:1 sessions, completing mentorship milestones, maintaining an active verified profile, and sharing helpful learning materials inside mentorship workspaces.',
  },
  {
    category: 'Mentorships & Sessions',
    q: 'What happens after I send a mentorship request?',
    a: 'Your request includes the skill you want to focus on and your learning goal note. Once the mentor accepts, a dedicated Mentorship Workspace opens where both of you can schedule 1:1 sessions, manage weekly milestone checklists, and exchange notes.',
  },
  {
    category: 'Mentorships & Sessions',
    q: 'How do milestones work inside a mentorship workspace?',
    a: 'Each mentorship workspace includes a structured milestone checklist so you and your mentor can break big goals into clear, checkable deliverables and track completion percentage over time.',
  },
  {
    category: 'Mentorships & Sessions',
    q: 'Can mentors and learners schedule sessions around their own time slots?',
    a: 'Yes. Mentors publish their preferred weekly availability slots on their profiles, and sessions are proposed and confirmed inside the mentorship workspace before any credits are escrowed.',
  },
  {
    category: 'Trust & Safety',
    q: 'How are mentor ratings and reviews verified?',
    a: 'Public reviews on SkillSwap can only be submitted by learners who have genuinely participated in an active or completed mentorship workspace—never anonymous or unverified third-party comments.',
  },
  {
    category: 'Trust & Safety',
    q: 'Is my data and credit ledger transparent?',
    a: 'Yes. Every credit transfer, escrow hold, refund, and reward bonus is recorded in your Wallet ledger with timestamps and status details so you always know where your balance stands.',
  },
];

export const FaqsPage = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openQuestion, setOpenQuestion] = useState(FAQ_ITEMS[0].q);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="bg-white dark:bg-slate-950">
      {/* 1. Hero Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 lg:px-8">
        <PageHeroBanner
          image="/images/hero-mentorship.jpg"
          imageAlt="Mentor and learner discussing goals"
          eyebrow="Help & Answers"
          title="Frequently Asked Questions"
          subtitle="Everything you need to know about joining SkillSwap, earning and spending community credits, booking 1:1 sessions, and tracking milestones."
          rightContent={
            <Link
              to="/about"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-150 hover:bg-white/20 active:scale-[0.99]"
            >
              About SkillSwap
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </section>

      {/* 2. Search & Category Filter */}
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC] p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions (e.g., credits, escrow, mentor, milestones)..."
                aria-label="Search FAQs"
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white pl-10 pr-4 text-sm text-[#172033] placeholder-[#64748B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-400"
              />
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {FAQ_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#1C3593] text-white shadow-xs'
                        : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#4338CA] hover:text-[#172033] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </RevealOnScroll>

        {/* 3. Accordion List */}
        <div className="mt-8 space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F8F9FC] px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/40">
              <HelpCircle className="mx-auto h-10 w-10 text-[#64748B]" />
              <h3 className="mt-3 font-display text-lg font-bold text-[#172033] dark:text-white">
                No matching questions found
              </h3>
              <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                Try clearing your search or switching back to all FAQ categories.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            filteredFaqs.map((item) => {
              const isOpen = openQuestion === item.q;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl bg-[#EEF1F5] transition-colors dark:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => setOpenQuestion(isOpen ? '' : item.q)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4.5 text-left"
                  >
                    <div>
                      <span className="mb-1 inline-block text-[11px] font-bold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                        {item.category}
                      </span>
                      <p className="font-display text-sm font-semibold text-[#172033] dark:text-white sm:text-base">
                        {item.q}
                      </p>
                    </div>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1C3593] text-white transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-6 pb-5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 4. Helpful Next Steps */}
        <RevealOnScroll>
          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-[24px] bg-[#E8EFFB] px-6 py-8 dark:bg-slate-900 sm:px-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1C3593] dark:bg-slate-800 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Still exploring?
              </div>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-[#172033] dark:text-white">
                See SkillSwap in Action
              </h2>
              <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-300">
                Browse real practitioners open for 1:1 sessions or create your free account with 100
                starting credits.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/mentors">
                <Button variant="outline">
                  <Compass className="h-4 w-4" />
                  Explore Mentors
                </Button>
              </Link>
              <Link to="/signup">
                <Button>
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </RevealOnScroll>
      </section>
    </div>
  );
};
