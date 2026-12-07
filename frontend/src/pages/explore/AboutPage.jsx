import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Handshake,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { userService } from '../../services/skillSwapService';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';

const MISSION_PILLARS = [
  {
    icon: ShieldCheck,
    tag: 'Verified Mentorship',
    title: 'Real Practitioners, Verified Outcomes',
    description:
      'Every mentor profile highlights concrete skills, proficiency level, weekly time slots, and reviews unlocked only after completed mentorship milestones.',
  },
  {
    icon: Coins,
    tag: 'Fair Credit Economy',
    title: 'Zero Forced One-to-One Swaps',
    description:
      'Traditional skill-swap platforms stall when two people do not need what the other teaches. Community credits let you learn first and mentor when ready.',
  },
  {
    icon: Target,
    tag: 'Structured Workspaces',
    title: 'Milestones Beyond Casual Chats',
    description:
      'Each accepted mentorship opens a shared workspace with weekly session scheduling, milestone checklists, progress tracking, and curated study links.',
  },
];

const PARTICIPATION_MODES = [
  {
    badge: 'LEARNER',
    title: 'Students & Career Builders',
    description:
      'Claim 100 starting credits on signup, explore mentors by skill or availability, and propose focused 1:1 learning goals right away.',
    highlights: [
      '100 starting credits upon registration',
      'Book 1:1 sessions synced to your schedule',
      'Track milestones & verified feedback',
    ],
    accent: 'border-[#1E3A8A]/20 bg-[#EEF2FF]/60 dark:border-indigo-900/50 dark:bg-indigo-950/30',
    badgeClass: 'bg-[#1E3A8A] text-white',
  },
  {
    badge: 'MENTOR',
    title: 'Practitioners & Domain Experts',
    description:
      'Share real-world engineering, design, product, or analytical expertise on your own weekly hours while earning credits and community recognition.',
    highlights: [
      'Full control over weekly availability slots',
      'Accept requests aligned with your expertise',
      'Earn credits, badges & leaderboard rank',
    ],
    accent: 'border-[#92400E]/20 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20',
    badgeClass: 'bg-[#92400E] text-white',
  },
  {
    badge: 'MENTOR + LEARNER',
    title: 'Dual Contributors',
    description:
      'Teach the skills you have mastered and use earned credits to learn emerging disciplines across the network—all from one unified dashboard.',
    highlights: [
      'Switch between teaching and learning anytime',
      'Reinvest mentoring credits into new skills',
      'Build a multi-disciplinary track record',
    ],
    accent: 'border-emerald-700/20 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20',
    badgeClass: 'bg-emerald-700 text-white',
  },
];

const HOW_CREDITS_WORK = [
  {
    step: '01',
    title: 'Start with 100 Credits',
    description:
      'Every new member receives 100 community credits immediately on signup so learning never waits on finding a mutual trade.',
  },
  {
    step: '02',
    title: 'Escrowed Fairly Per Session',
    description:
      'When a 1:1 session is confirmed, credits are held safely in escrow and released to the mentor only when the session completes.',
  },
  {
    step: '03',
    title: 'Earn by Mentoring & Milestones',
    description:
      'Mentors earn credits for completed sessions, reaching mentorship milestones, and keeping profiles complete and responsive.',
  },
  {
    step: '04',
    title: 'Unlock Badges & Recognition',
    description:
      'Consistent contributors unlock verified achievement badges, climb the community leaderboard, and gain higher discovery visibility.',
  },
];

export const AboutPage = () => {
  const { data: statsData } = useQuery({
    queryKey: ['platform-stats-about'],
    queryFn: userService.getPlatformStats,
    staleTime: 60000,
  });

  const stats = statsData?.stats || {};

  const statItems = [
    {
      label: 'Community Members',
      value: typeof stats.totalUsers === 'number' ? stats.totalUsers : '—',
      icon: Users,
    },
    {
      label: 'Active Mentors',
      value: typeof stats.totalMentors === 'number' ? stats.totalMentors : '—',
      icon: Handshake,
    },
    {
      label: 'Listed Skills',
      value: typeof stats.totalSkills === 'number' ? stats.totalSkills : '—',
      icon: BookOpen,
    },
    {
      label: 'Completed Mentorships',
      value: typeof stats.completedMentorships === 'number' ? stats.completedMentorships : '—',
      icon: Award,
    },
  ];

  return (
    <div className="bg-white dark:bg-slate-950">
      {/* 1. Hero Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 lg:px-8">
        <PageHeroBanner
          image="/images/mentors-community.jpg"
          imageAlt="SkillSwap practitioners and learners collaborating"
          eyebrow="About SkillSwap"
          livePulse
          title="Learn Together. Grow With Real Practitioners."
          subtitle="SkillSwap is a community mentorship and skill-exchange platform built to replace noisy feeds and rigid 1:1 barter with structured 1:1 guidance, shared milestones, and fair community credits."
          rightContent={
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/mentors"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#1C3593] shadow-xs transition-all duration-150 hover:bg-indigo-50 active:scale-[0.99]"
              >
                <Compass className="h-4 w-4" />
                Explore Mentors
              </Link>
              <Link
                to="/faqs"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-150 hover:bg-white/20 active:scale-[0.99]"
              >
                Read FAQs
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          }
        />
      </section>

      {/* 2. Mission & Live Community Snapshot */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                Why We Built SkillSwap
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#172033] dark:text-white sm:text-4xl">
                Direct Mentorship Without Gatekeeping or Forced Trades
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#64748B] dark:text-slate-300 sm:text-base">
                Most people do not struggle from a lack of tutorials—they get stuck when applying
                concepts to real systems, portfolios, or career transitions. At the same time,
                traditional skill-barter fails because learning needs rarely line up symmetrically
                between two people.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B] dark:text-slate-300 sm:text-base">
                SkillSwap solves both problems with a transparent credit network and structured
                mentorship workspaces. Learners get direct, practical guidance from vetted
                practitioners, while mentors build verified impact and earn credits they can
                reinvest whenever they want to learn something new.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              {statItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.label} className="p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="mt-4 font-display text-2xl font-extrabold text-[#172033] tabular-nums dark:text-white sm:text-3xl">
                      {item.value}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#64748B] dark:text-slate-400">
                      {item.label}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* 3. Three Core Pillars */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13256B] via-[#1C3593] to-[#2341AF] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">
                Platform Principles
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Built Around Trust, Clarity, and Follow-Through
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {MISSION_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <RevealOnScroll key={pillar.tag} delay={idx * 80}>
                    <div className="flex h-full flex-col rounded-2xl bg-white p-7 text-[#172033] shadow-xl">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1C3593] text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <p className="mt-5 text-[11px] font-bold uppercase tracking-widest text-[#4338CA]">
                        {pillar.tag}
                      </p>
                      <h3 className="mt-1.5 font-display text-xl font-bold text-[#172033]">
                        {pillar.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                        {pillar.description}
                      </p>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 4. Ways to Participate */}
      <section className="bg-white py-16 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                Flexible Roles
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#172033] dark:text-white sm:text-4xl">
                One Platform, Three Ways to Contribute
              </h2>
              <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
                Join in the mode that fits you today—and switch anytime from your dashboard.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {PARTICIPATION_MODES.map((mode) => (
                <div
                  key={mode.badge}
                  className={`flex flex-col justify-between rounded-2xl border p-6 ${mode.accent}`}
                >
                  <div>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold tracking-wider ${mode.badgeClass}`}
                    >
                      {mode.badge}
                    </span>
                    <h3 className="mt-4 font-display text-xl font-bold text-[#172033] dark:text-white">
                      {mode.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
                      {mode.description}
                    </p>
                  </div>

                  <ul className="mt-6 space-y-2.5 border-t border-black/5 pt-4 dark:border-white/10">
                    {mode.highlights.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2 text-xs font-medium text-[#172033] dark:text-slate-200"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA] dark:text-indigo-400" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 5. How the Credit System Works */}
      <section className="border-y border-[#E5E7EB] bg-[#F8F9FC] py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                  Community Credit Flow
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#172033] dark:text-white sm:text-4xl">
                  How Credits Keep Exchanges Fair
                </h2>
              </div>
              <Link to="/skills">
                <Button variant="outline" size="sm">
                  <Layers className="h-4 w-4" />
                  Browse Skill Tracks
                </Button>
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_CREDITS_WORK.map((item) => (
                <Card key={item.step} className="flex flex-col justify-between p-6">
                  <div>
                    <span className="inline-flex rounded-full bg-[#EEF2FF] px-3 py-1 font-display text-xs font-extrabold text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-300">
                      Step {item.step}
                    </span>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#172033] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 6. Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="flex flex-col items-start justify-between gap-6 rounded-[24px] bg-[#E8EFFB] px-6 py-10 dark:bg-slate-900 sm:px-10 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1C3593] shadow-xs dark:bg-slate-800 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Ready to start?
              </div>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-[#172033] dark:text-white sm:text-3xl">
                Join SkillSwap With 100 Free Community Credits
              </h2>
              <p className="mt-2 text-sm text-[#475569] dark:text-slate-300">
                Create your account in under a minute, browse active mentors, or explore our FAQs
                to see how sessions and milestones work.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/signup">
                <Button size="lg">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/faqs">
                <Button variant="outline" size="lg">
                  View FAQs
                </Button>
              </Link>
            </div>
          </div>
        </RevealOnScroll>
      </section>
    </div>
  );
};
