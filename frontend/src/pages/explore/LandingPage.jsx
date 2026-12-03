import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  Eye,
  Handshake,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { skillService, userService } from '../../services/skillSwapService';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { AnimatedCounter, RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, StarRating } from '../../components/common/States';
import { MentorCard } from '../../components/mentors/MentorCard';
import { BrandSplashIntro } from '../../components/brand/BrandSplashIntro';
import { SkillDomainIcon } from '../../components/brand/SkillVisuals';
import { formatDate } from '../../utils/constants';

const QUICK_TOPICS = ['React', 'System Design', 'UI/UX Design', 'AWS Architecture', 'Data Visualization'];

const HERO_ROLE_CARDS = [
  {
    id: 'learner',
    pill: 'LEARNER',
    title: 'Students & Learners',
    description: 'Learn with clarity. Upskill directly with practitioners and milestone check-ins.',
    image: '/avatars/aisha-patel.jpg',
    imageAlt: 'Community learner portrait',
    to: '/signup?mode=learner',
    bgClass:
      'bg-gradient-to-br from-[#2B3D5B]/85 via-[#22324C]/80 to-[#182338]/90 hover:border-sky-300/45',
  },
  {
    id: 'mentor',
    pill: 'MENTOR',
    title: 'Practitioners & Experts',
    description: 'Share real-world expertise, set your own weekly schedule, and earn credits.',
    image: '/avatars/marcus-chen.jpg',
    imageAlt: 'Experienced mentor portrait',
    to: '/signup?mode=mentor',
    bgClass:
      'bg-gradient-to-br from-[#6B442A]/85 via-[#523320]/80 to-[#392214]/90 hover:border-amber-300/45',
  },
  {
    id: 'both',
    pill: 'MENTOR + LEARNER',
    title: 'Dual Contributors',
    description: 'Teach what you know well while mastering new skills—zero forced trades.',
    image: '/avatars/priya-nair.jpg',
    imageAlt: 'Dual mentor and learner portrait',
    to: '/signup?mode=both',
    bgClass:
      'bg-gradient-to-br from-[#2D443E]/85 via-[#223531]/80 to-[#182724]/90 hover:border-emerald-300/45',
  },
];

const MARQUEE_DISCIPLINES = [
  'Web Development',
  'System Design',
  'Cloud Computing',
  'UI/UX Design',
  'Machine Learning',
  'Data Visualization',
  'Career Development',
  'Communication',
  'Docker & Kubernetes',
];

const CORE_PILLARS = [
  {
    tag: 'TRUST',
    title: 'Trust Built Through Real Sessions',
    description:
      'Every mentor rating and completion review comes strictly from finished mentorship workspaces and real learners.',
    icon: ShieldCheck,
    watermark: Target,
  },
  {
    tag: 'TRANSPARENCY',
    title: 'Transparency In Every Credit & Goal',
    description:
      'Start with 100 community credits, track session agendas clearly, and see every credit earned or spent in your wallet.',
    icon: Eye,
    watermark: Layers,
  },
  {
    tag: 'TECHNOLOGY',
    title: 'Smart Matching, Zero Forced Trades',
    description:
      'Filter practitioners by discipline, skill level, and live weekly slots—join to learn, teach, or both on your terms.',
    icon: Code2,
    watermark: Compass,
  },
];

const GAIN_CARDS = [
  {
    num: '01.',
    title: 'Verified Skill Network',
    description:
      'Connect directly with practicing engineers, designers, analysts, and leaders sharing proven real-world workflows.',
  },
  {
    num: '02.',
    title: 'Transparent Credit Flow',
    description:
      'Community credits keep exchanges fair and rewarding without requiring an awkward direct one-to-one skill swap.',
  },
  {
    num: '03.',
    title: 'Meaningful Milestone Impact',
    description:
      'Turn every mentorship into clear weekly goals, checklists, shared resources, and documented progress.',
  },
  {
    num: '04.',
    title: 'Flexible Multi-Domain Access',
    description:
      'Switch smoothly between disciplines as your goals evolve—from backend systems to product design and interviews.',
  },
];

const JOURNEY_STEPS = [
  {
    step: 'Step 01',
    title: 'Join in Your Preferred Mode',
    description:
      'Sign up as a Learner, Mentor, or Dual Contributor in under a minute and claim 100 starting community credits.',
  },
  {
    step: 'Step 02',
    title: 'Set Clear Skill Preferences',
    description:
      'Pick topics you want to learn or teach, or leave a custom note so matches reflect your real goals and level.',
  },
  {
    step: 'Step 03',
    title: 'Discover Right Practitioners',
    description:
      'Browse real mentors by category, experience level, weekly time slots, ratings, and completed sessions.',
  },
  {
    step: 'Step 04',
    title: 'Send a Focused Request',
    description:
      'Propose what you want to achieve so your mentor accepts with aligned expectations before sessions start.',
  },
  {
    step: 'Step 05',
    title: 'Collaborate in Live Workspaces',
    description:
      'Schedule 1:1 sessions, check off structured milestones together, and exchange curated learning resources.',
  },
  {
    step: 'Step 06',
    title: 'Unlock Reviews & Credits',
    description:
      'Complete mentorship milestones to earn verified community reviews, reward badges, and credits to grow further.',
  },
];

const FAQS = [
  {
    q: 'What is SkillSwap?',
    a: 'SkillSwap is a community mentorship and skill-exchange platform connecting learners directly with experienced practitioners through 1:1 sessions, milestone workspaces, and a fair community credit system.',
  },
  {
    q: 'Do I have to teach a skill before I can start learning?',
    a: 'No. Every new account receives 100 starting credits on signup so you can learn immediately with zero forced reciprocal trades. Whenever you are ready to mentor others, you earn additional credits.',
  },
  {
    q: 'How are mentors and reviews verified on the platform?',
    a: 'Public reviews on SkillSwap can only be submitted after completing real mentorship milestones and sessions inside an active workspace—never anonymous unverified comments.',
  },
  {
    q: 'Can I switch between Learner and Mentor later?',
    a: 'Yes! You can join as a Learner, Mentor, or Both anytime, and update your teach/learn skills or weekly availability right from your dashboard.',
  },
];

export const LandingPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeJourneyIdx, setActiveJourneyIdx] = useState(5);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const skillsTrackRef = useRef(null);
  const navigate = useNavigate();

  const { data: statsData } = useQuery({
    queryKey: ['platform-stats'],
    queryFn: userService.getPlatformStats,
    staleTime: 60000,
  });

  const { data: mentorsData, isLoading: mentorsLoading } = useQuery({
    queryKey: ['featured-mentors'],
    queryFn: () => userService.getUsers({ mode: 'mentor', limit: 3, sort: 'rating' }),
    staleTime: 60000,
  });

  const { data: skillsData } = useQuery({
    queryKey: ['popular-skills'],
    queryFn: () => skillService.getSkills({ grouped: 'true' }),
    staleTime: 60000,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories-landing'],
    queryFn: () => skillService.getCategories(),
    staleTime: 60000,
  });

  const stats = statsData?.stats || {};
  const featuredReviews = statsData?.featuredReviews || [];
  const featuredMentors = mentorsData?.users || [];
  const allPopularSkills = skillsData?.skills || [];
  const categories = (categoriesData?.categories || []).slice(0, 6);

  const skillCategoryTabs = useMemo(() => {
    const names = Array.from(
      new Set(allPopularSkills.map((s) => s.category?.name).filter(Boolean))
    ).slice(0, 5);
    return ['All', ...names];
  }, [allPopularSkills]);

  const filteredSkills = useMemo(() => {
    const list =
      selectedCategory === 'All'
        ? allPopularSkills
        : allPopularSkills.filter((s) => s.category?.name === selectedCategory);
    return list.slice(0, 10);
  }, [allPopularSkills, selectedCategory]);

  const handleSearch = (e) => {
    e.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/mentors?search=${encodeURIComponent(query)}` : '/mentors');
  };

  const scrollSkillsTrack = (direction) => {
    if (!skillsTrackRef.current) return;
    const distance = direction === 'left' ? -340 : 340;
    skillsTrackRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  const impactStats = [
    {
      label: 'Active Community Members Learning & Mentoring',
      value: typeof stats.totalUsers === 'number' ? stats.totalUsers : null,
      icon: Users,
    },
    {
      label: 'Practicing Mentors Open For 1:1 Guidance',
      value: typeof stats.totalMentors === 'number' ? stats.totalMentors : null,
      icon: Handshake,
    },
    {
      label: 'Practical Skills Listed Across Active Tracks',
      value: typeof stats.totalSkills === 'number' ? stats.totalSkills : null,
      icon: BookOpen,
    },
    {
      label: 'Completed Mentorships With Verified Feedback',
      value: typeof stats.completedMentorships === 'number' ? stats.completedMentorships : null,
      icon: Target,
    },
  ];

  return (
    <div className="bg-white dark:bg-slate-950">
      <BrandSplashIntro />

      {/* 1. Framed Photo Editorial Hero + 3 Motion Role Cards */}
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] bg-[#0F172A] shadow-[0_24px_60px_rgba(15,23,42,0.16)]">
          {/* Background Image with Slow Motion Zoom */}
          <img
            src="/images/hero-mentorship.jpg"
            alt="Practitioner and learner collaborating together"
            className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          {/* Rich Editorial Gradient Overlay */}
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#0B1224]/80 via-[#111C38]/55 to-[#0B1224]/95"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col justify-between px-6 pb-7 pt-10 sm:px-10 sm:pb-9 sm:pt-14 lg:px-12">
            {/* Upper Hero Content */}
            <div className="grid items-end gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/95 backdrop-blur-md">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  Community Skill Exchange &amp; Live 1:1 Mentorship
                </div>

                <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
                  Expand Your Expertise.
                  <br />
                  <span className="text-indigo-300">Grow With Real Mentors.</span>
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                  Connect directly with practicing engineers, designers, and analysts on your own
                  weekly schedule—learn through structured milestones with zero forced trades.
                </p>
              </div>

              {/* Integrated Hero Search */}
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleSearch}
                  className="flex flex-col gap-2 rounded-2xl border border-white/20 bg-white/95 p-2 shadow-xl backdrop-blur-md transition-shadow focus-within:ring-2 focus-within:ring-indigo-300 dark:bg-slate-900/95 sm:flex-row sm:items-center"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      aria-label="Search skills or mentors"
                      placeholder="What do you want to learn?"
                      className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-[#172033] placeholder:text-[#64748B] focus:outline-none dark:text-white"
                    />
                  </div>
                  <Button type="submit" size="md" className="shrink-0 rounded-xl">
                    Find Mentors
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-300">Popular:</span>
                  {QUICK_TOPICS.slice(0, 4).map((topic) => (
                    <Link
                      key={topic}
                      to={`/mentors?search=${encodeURIComponent(topic)}`}
                      className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-medium text-white/90 backdrop-blur-sm transition-colors hover:bg-white/20"
                    >
                      {topic}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom 3 Overlapping Glass Role Cards */}
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {HERO_ROLE_CARDS.map((card, idx) => (
                <Link
                  key={card.id}
                  to={card.to}
                  style={{ transitionDelay: `${idx * 60}ms` }}
                  className={`group relative flex min-h-[188px] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 p-5 text-white shadow-lg backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${card.bgClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                      {card.pill}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#172033] transition-transform duration-300 group-hover:rotate-45 group-hover:scale-105">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="mt-4 pr-24 sm:pr-28">
                    <h2 className="font-display text-lg font-bold leading-snug text-white">
                      {card.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                      {card.description}
                    </p>
                  </div>

                  {/* Subtle Tilted Real Portrait Frame */}
                  <div className="pointer-events-none absolute -bottom-2 right-3 h-24 w-24 overflow-hidden rounded-2xl border-2 border-white/25 shadow-md transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-2deg]">
                    <img
                      src={card.image}
                      alt={card.imageAlt}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Continuous Discipline Marquee Strip */}
      <div className="overflow-hidden border-y border-[#E5E7EB] bg-white py-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="animate-marquee items-center gap-6">
          {[...MARQUEE_DISCIPLINES, ...MARQUEE_DISCIPLINES].map((item, idx) => (
            <Link
              key={`${item}-${idx}`}
              to={`/mentors?search=${encodeURIComponent(item)}`}
              className="group inline-flex shrink-0 items-center gap-2.5 rounded-full border border-[#E5E7EB] bg-[#F8F9FC] px-4 py-2 text-xs font-semibold text-[#172033] transition-colors hover:border-[#4338CA] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500"
            >
              <SkillDomainIcon categoryName={item} size="sm" />
              <span>{item}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* 3. Editorial Impact Intro + Animated Count-Up Stats */}
      <section className="bg-white py-16 dark:bg-slate-950 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                  The SkillSwap Edge
                </p>
                <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#172033] dark:text-white sm:text-4xl">
                  Practical Mentorship{' '}
                  <span className="text-[#1C3593] dark:text-indigo-400">
                    Replacing Endless Guesswork
                  </span>
                </h2>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to="/signup"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[#1C3593] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-[#162768] hover:shadow-md"
                  >
                    Be Part of SkillSwap
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                  <Link
                    to="/mentors"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] px-4 py-2.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-800 dark:text-slate-200"
                  >
                    Browse Mentors
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 lg:pt-6">
                <p className="text-base leading-relaxed text-[#64748B] dark:text-slate-300">
                  Real growth happens faster when guided by someone who has already solved the
                  problems you are facing—with clear session plans, milestone checklists, and honest
                  peer reviews.
                </p>
              </div>
            </div>

            {/* Oversized Animated Metric Blocks */}
            <div className="mt-14 grid grid-cols-2 gap-6 border-t border-[#E5E7EB] pt-10 dark:border-slate-800 lg:grid-cols-4">
              {impactStats.map((item, idx) => (
                <RevealOnScroll key={item.label} delay={idx * 90} className="group">
                  <div className="rounded-2xl border border-transparent p-4 transition-all duration-300 hover:border-[#E5E7EB] hover:bg-[#F8F9FC] dark:hover:border-slate-800 dark:hover:bg-slate-900/60">
                    <p className="font-display text-4xl font-extrabold tracking-tight text-[#1C3593] dark:text-indigo-400 sm:text-5xl">
                      <AnimatedCounter value={item.value} />
                    </p>
                    <p className="mt-2.5 text-sm font-medium leading-snug text-[#172033] dark:text-slate-200">
                      {item.label}
                    </p>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 4. Filterable Popular Skills Horizontal Track */}
      <section className="border-y border-[#E5E7EB] bg-[#F8F9FC] py-16 dark:border-slate-800 dark:bg-slate-900/40 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                  Skill Tracks
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#172033] dark:text-white sm:text-4xl">
                  Popular Skills{' '}
                  <span className="text-[#1C3593] dark:text-indigo-400">Guided on SkillSwap</span>
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollSkillsTrack('left')}
                  aria-label="Scroll skills left"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#172033] transition-colors hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSkillsTrack('right')}
                  aria-label="Scroll skills right"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#172033] transition-colors hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  to="/skills"
                  className="ml-1 inline-flex items-center gap-2 rounded-full border border-[#1C3593] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1C3593] transition-colors hover:bg-[#1C3593] hover:text-white dark:border-indigo-400 dark:text-indigo-300 dark:hover:bg-indigo-600 dark:hover:text-white"
                >
                  View All
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Category Filter Pills */}
            {skillCategoryTabs.length > 1 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {skillCategoryTabs.map((tab) => {
                  const active = selectedCategory === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setSelectedCategory(tab)}
                      className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                        active
                          ? 'bg-[#1C3593] text-white shadow-sm'
                          : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#4338CA] hover:text-[#172033] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Horizontal Animated Card Rail */}
            <div
              ref={skillsTrackRef}
              className="mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4"
            >
              {filteredSkills.map((skill, idx) => {
                const isFeatured = idx % 4 === 3;
                return (
                  <Link
                    key={skill.slug}
                    to={`/skills/${skill.slug}`}
                    className={`group flex w-[290px] shrink-0 snap-start flex-col justify-between rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:w-[310px] ${
                      isFeatured
                        ? 'border-[#1C3593] bg-[#142874] text-white shadow-md'
                        : 'border-[#E5E7EB] bg-white text-[#172033] dark:border-slate-800 dark:bg-slate-900 dark:text-white'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isFeatured
                              ? 'border border-white/25 bg-white/10 text-white'
                              : 'border border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {skill.category?.name || 'General'}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                            isFeatured
                              ? 'bg-white/15 text-indigo-100'
                              : 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-300'
                          }`}
                        >
                          {skill.mentorCount} mentor{skill.mentorCount === 1 ? '' : 's'}
                        </span>
                      </div>

                      <h3
                        className={`mt-4 font-display text-lg font-bold leading-snug ${
                          isFeatured ? 'text-white' : 'text-[#172033] dark:text-white'
                        }`}
                      >
                        {skill.name}
                      </h3>
                      <p
                        className={`mt-2 line-clamp-2 text-xs leading-relaxed ${
                          isFeatured ? 'text-indigo-100/90' : 'text-[#64748B] dark:text-slate-400'
                        }`}
                      >
                        {skill.sampleDescription ||
                          'Guided 1:1 sessions, architecture feedback, and milestone coaching.'}
                      </p>
                    </div>

                    {/* Visual Cover Band + Action Pill */}
                    <div className="mt-6">
                      <div
                        className={`relative flex items-center justify-between overflow-hidden rounded-xl p-4 transition-colors ${
                          isFeatured
                            ? 'bg-white/10'
                            : 'bg-gradient-to-br from-[#EEF2FF] via-[#E0E7FF]/70 to-[#F8F9FC] dark:from-slate-800 dark:to-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <SkillDomainIcon
                            categoryName={skill.category?.name}
                            skillName={skill.name}
                            size="sm"
                          />
                          <span
                            className={`text-xs font-semibold ${
                              isFeatured ? 'text-white' : 'text-[#172033] dark:text-slate-200'
                            }`}
                          >
                            1:1 Mentorship
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-transform duration-300 group-hover:translate-x-0.5 ${
                            isFeatured
                              ? 'bg-white text-[#142874]'
                              : 'bg-[#1C3593] text-white'
                          }`}
                        >
                          Explore
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 5. Deep Royal Indigo Pillars Band (Trust, Transparency, Technology) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13256B] via-[#1C3593] to-[#2341AF] py-16 text-white sm:py-24">
        {/* Ambient Motion Backdrop Circles */}
        <div
          className="animate-float-slow pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10 bg-white/[0.03]"
          aria-hidden="true"
        />
        <div
          className="animate-float-delayed pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full border border-white/10 bg-white/[0.03]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">
                Built For Real Outcomes
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Trust, Transparency and Structure Drive Every Outcome.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {CORE_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                const Watermark = pillar.watermark;
                return (
                  <RevealOnScroll key={pillar.tag} delay={idx * 90}>
                    <div className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-white p-7 text-[#172033] shadow-xl transition-all duration-300 hover:-translate-y-1.5">
                      <div>
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1C3593] text-white transition-transform duration-300 group-hover:scale-105">
                          <Icon className="h-5 w-5" />
                        </div>
                        <p className="mt-5 text-[11px] font-bold uppercase tracking-widest text-[#4338CA]">
                          {pillar.tag}
                        </p>
                        <h3 className="mt-1.5 font-display text-xl font-bold leading-snug text-[#172033]">
                          {pillar.title}
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                          {pillar.description}
                        </p>
                      </div>

                      <Watermark
                        className="pointer-events-none absolute -bottom-4 -right-4 h-28 w-28 text-[#EEF2FF] transition-transform duration-500 group-hover:scale-110 group-hover:text-[#E0E7FF]"
                        aria-hidden="true"
                      />
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 6. What You'll Gain — 4 Tall Soft Ice-Blue Cards */}
      <section className="bg-white py-16 dark:bg-slate-950 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="grid items-end gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                  What You&apos;ll Gain
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#172033] dark:text-white sm:text-4xl">
                  Build Practical{' '}
                  <span className="text-[#1C3593] dark:text-indigo-400">Skills and Unlock</span> New
                  Career Opportunities
                </h2>
              </div>
              <div className="lg:col-span-5">
                <div className="hidden h-px w-full bg-[#E5E7EB] dark:bg-slate-800 lg:block" />
              </div>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {GAIN_CARDS.map((card, idx) => (
                <RevealOnScroll key={card.num} delay={idx * 80}>
                  <div className="flex h-full min-h-[250px] flex-col justify-between rounded-2xl bg-[#E8EFFB] p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-[#DCE7FA] dark:bg-slate-900 dark:hover:bg-slate-800/90">
                    <div>
                      <span className="font-display text-lg font-extrabold text-[#1C3593] dark:text-indigo-400">
                        {card.num}
                      </span>
                      <h3 className="mt-1 font-display text-xl font-bold leading-snug text-[#172033] dark:text-white">
                        {card.title}
                      </h3>
                    </div>
                    <p className="mt-8 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                      {card.description}
                    </p>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 7. Interactive 6-Step Journey Grid */}
      <section className="border-y border-[#E5E7EB] bg-[#F8F9FC] py-16 dark:border-slate-800 dark:bg-slate-900/40 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                How It Works
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#172033] dark:text-white sm:text-4xl">
                Your Mentorship Journey in Six Clear Steps
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {JOURNEY_STEPS.map((item, idx) => {
                const isActive = activeJourneyIdx === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onMouseEnter={() => setActiveJourneyIdx(idx)}
                    onClick={() => setActiveJourneyIdx(idx)}
                    className={`group flex flex-col items-start justify-between rounded-2xl border p-6 text-left transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'border-[#1C3593] bg-[#1C3593] text-white shadow-lg -translate-y-1'
                        : 'border-[#E5E7EB] bg-white text-[#172033] hover:border-[#4338CA]/40 dark:border-slate-800 dark:bg-slate-900 dark:text-white'
                    }`}
                  >
                    <span
                      className={`inline-flex rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                        isActive
                          ? 'bg-white text-[#1C3593]'
                          : 'bg-[#1C3593] text-white'
                      }`}
                    >
                      {item.step}
                    </span>

                    <div className="mt-6">
                      <h3
                        className={`font-display text-lg font-bold ${
                          isActive ? 'text-white' : 'text-[#172033] dark:text-white'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p
                        className={`mt-2 text-xs leading-relaxed ${
                          isActive ? 'text-indigo-100' : 'text-[#64748B] dark:text-slate-400'
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 8. Featured Mentors (Live DB Practitioners) */}
      <section className="bg-white py-16 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                  Community Mentors
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                  Featured Practitioners
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Highest-rated mentors currently open for 1:1 sessions and milestone coaching.
                </p>
              </div>
              <Link to="/mentors">
                <Button variant="outline" size="sm">
                  Explore All Mentors
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {mentorsLoading ? (
              <CardSkeleton count={3} />
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {featuredMentors.map((mentor) => (
                  <MentorCard key={mentor._id} mentor={mentor} showSaveButton={false} />
                ))}
              </div>
            )}
          </RevealOnScroll>
        </div>
      </section>

      {/* 9. Animated Milestones & Credentials Orbit Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="overflow-hidden rounded-[28px] bg-[#E8EFFB] px-6 py-12 dark:bg-slate-900 sm:px-12 sm:py-14">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              {/* Left Animated Vector Orbit Diagram */}
              <div className="relative flex min-h-[290px] items-center justify-center lg:col-span-6">
                <svg
                  viewBox="0 0 380 280"
                  className="h-full max-h-[280px] w-full max-w-[380px]"
                  fill="none"
                  aria-hidden="true"
                >
                  {/* Animated Dashed Orbit Paths */}
                  <ellipse
                    cx="190"
                    cy="145"
                    rx="145"
                    ry="95"
                    stroke="#1C3593"
                    strokeOpacity="0.28"
                    strokeWidth="2"
                    className="animate-dash-flow"
                  />
                  <ellipse
                    cx="190"
                    cy="145"
                    rx="95"
                    ry="62"
                    stroke="#4338CA"
                    strokeOpacity="0.35"
                    strokeWidth="1.5"
                    className="animate-dash-flow"
                  />
                  {/* Center Collaboration Ring */}
                  <circle cx="190" cy="145" r="44" fill="#1C3593" />
                  <circle cx="190" cy="145" r="54" stroke="#1C3593" strokeOpacity="0.18" strokeWidth="6" />
                </svg>

                {/* Center Badge Icon */}
                <div className="pointer-events-none absolute flex h-20 w-20 items-center justify-center rounded-full text-white">
                  <Award className="h-9 w-9" />
                </div>

                {/* Floating Motion Pills around Orbit */}
                <div className="animate-float-slow absolute left-2 top-5 rounded-xl border border-white/80 bg-white px-3.5 py-2 shadow-md dark:border-slate-700 dark:bg-slate-800 sm:left-6">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1C3593] dark:text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>100 Starting Credits</span>
                  </div>
                </div>

                <div className="animate-float-delayed absolute right-2 top-6 rounded-xl border border-white/80 bg-white px-3.5 py-2 shadow-md dark:border-slate-700 dark:bg-slate-800 sm:right-6">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#15803D] dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Milestone Checklists</span>
                  </div>
                </div>

                <div className="animate-float-delayed absolute bottom-5 left-3 rounded-xl border border-white/80 bg-white px-3.5 py-2 shadow-md dark:border-slate-700 dark:bg-slate-800 sm:left-8">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#172033] dark:text-slate-100">
                    <CalendarCheck className="h-3.5 w-3.5 text-[#4338CA]" />
                    <span>1:1 Scheduled Sessions</span>
                  </div>
                </div>

                <div className="animate-float-slow absolute bottom-6 right-3 rounded-xl border border-white/80 bg-white px-3.5 py-2 shadow-md dark:border-slate-700 dark:bg-slate-800 sm:right-8">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1C3593] dark:text-indigo-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Verified Reviews</span>
                  </div>
                </div>
              </div>

              {/* Right Content */}
              <div className="lg:col-span-6">
                <span className="inline-flex rounded-full bg-[#1C3593] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  Verified Outcomes
                </span>
                <h2 className="mt-4 font-display text-3xl font-extrabold text-[#172033] dark:text-white sm:text-4xl">
                  Milestones &amp; Credentials{' '}
                  <span className="font-normal text-[#1C3593] dark:text-indigo-300">
                    That Open Doors
                  </span>
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#475569] dark:text-slate-300 sm:text-base">
                  Your progress on SkillSwap goes beyond casual chats. Track every session, close
                  hands-on project milestones, and build a verifiable track record reviewed by
                  real mentors and learners.
                </p>
                <div className="mt-7">
                  <Link
                    to="/signup"
                    className="group inline-flex items-center gap-3 rounded-full bg-[#1C3593] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md transition-all hover:bg-[#142874] hover:shadow-lg"
                  >
                    Join Now
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* 10. Verified Community Reviews (Genuine database records only) */}
      {featuredReviews.length > 0 && (
        <section className="bg-white py-16 dark:bg-slate-950">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="mb-10 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#15803D] dark:text-emerald-400">
                  Verified Mentorship Reviews
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                  Recent feedback from completed mentorships
                </h2>
              </div>
              <div className="grid gap-6 md:grid-cols-3">
                {featuredReviews.map((review) => (
                  <Card key={review._id} hover className="flex flex-col justify-between bg-white p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <StarRating rating={review.rating} />
                        {review.mentorship?.skillName && (
                          <Badge variant="indigo">{review.mentorship.skillName}</Badge>
                        )}
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-[#172033] dark:text-slate-300">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    </div>
                    <div className="mt-5 flex items-center gap-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                      <Avatar
                        src={review.learner?.profileImage}
                        name={review.learner?.fullName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#172033] dark:text-white">
                          {review.learner?.fullName}
                        </p>
                        <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                          Mentored by {review.mentor?.fullName} • {formatDate(review.createdAt)}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </RevealOnScroll>
          </div>
        </section>
      )}

      {/* 11. Smooth FAQ Accordion Section */}
      <section className="border-t border-[#E5E7EB] bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#4338CA] dark:text-indigo-400">
                  FAQs
                </p>
                <h2 className="mt-2 font-display text-3xl font-extrabold text-[#172033] dark:text-white sm:text-4xl">
                  Frequently Asked{' '}
                  <span className="text-[#1C3593] dark:text-indigo-400">Questions</span>
                </h2>
                <p className="mt-3 text-sm text-[#64748B] dark:text-slate-400">
                  Everything you need to know about joining SkillSwap, community credits, and
                  1:1 mentorships.
                </p>
              </div>

              <div className="space-y-3 lg:col-span-7">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={item.q}
                      className="overflow-hidden rounded-2xl bg-[#EEF1F5] transition-colors dark:bg-slate-900"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left"
                      >
                        <span className="font-display text-sm font-semibold text-[#172033] dark:text-white sm:text-base">
                          {item.q}
                        </span>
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
                })}
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Explore Disciplines Quick Links */}
      {categories.length > 0 && (
        <section className="border-t border-[#E5E7EB] bg-[#F8F9FC] py-10 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Browse Disciplines:
            </span>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/mentors?category=${cat._id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#172033] transition-colors hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  {cat.name}
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
