import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Compass,
  GraduationCap,
  Handshake,
  Search,
  Target,
  Users,
} from 'lucide-react';
import { skillService, userService } from '../../services/skillSwapService';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { CardSkeleton, StarRating } from '../../components/common/States';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { MentorCard } from '../../components/mentors/MentorCard';
import { BrandSplashIntro } from '../../components/brand/BrandSplashIntro';
import { SkillDomainIcon } from '../../components/brand/SkillVisuals';
import { formatDate } from '../../utils/constants';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose your learning or teaching focus',
    description:
      'Join as a Learner, a Mentor, or Both. Share skills you know or request help in new areas—no forced reciprocal trades required.',
    icon: Users,
  },
  {
    step: '02',
    title: 'Match with real practitioners',
    description:
      'Filter by discipline, proficiency level, weekly availability, and ratings—or explore transparent skill-based mentor matches.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'Learn with structure & accountability',
    description:
      'Book 1:1 sessions with community credits, track milestone checklists in your mentorship workspace, and earn verified reviews.',
    icon: CalendarCheck,
  },
];

const QUICK_TOPICS = ['React', 'System Design', 'UI/UX Design', 'AWS Architecture', 'Data Visualization'];

export const LandingPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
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
  const popularSkills = (skillsData?.skills || []).slice(0, 8);
  const categories = (categoriesData?.categories || []).slice(0, 6);

  const handleSearch = (e) => {
    e.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/mentors?search=${encodeURIComponent(query)}` : '/mentors');
  };

  const statItems = [
    { label: 'Active Members', value: stats.totalUsers ?? '—', icon: Users },
    { label: 'Verified Mentors', value: stats.totalMentors ?? '—', icon: Handshake },
    { label: 'Skills Listed', value: stats.totalSkills ?? '—', icon: BookOpen },
    { label: 'Completed Mentorships', value: stats.completedMentorships ?? '—', icon: Target },
  ];

  return (
    <div className="bg-white dark:bg-slate-950">
      <BrandSplashIntro />

      {/* Hero Section */}
      <section className="border-b border-[#E5E7EB] bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-18 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge variant="indigo" className="mb-4 px-3 py-1 text-xs">
                <GraduationCap className="h-3.5 w-3.5" />
                Community Skill Exchange &amp; Mentorship Platform
              </Badge>
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#172033] dark:text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1]">
                Learn together.{' '}
                <span className="text-[#4338CA] dark:text-indigo-400">Grow together.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#64748B] dark:text-slate-300 sm:text-lg">
                Connect directly with experienced practitioners to build practical skills in
                programming, design, data, communication, and business—or guide learners on your
                own weekly schedule.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC] p-2 shadow-xs transition-shadow focus-within:border-[#4338CA] focus-within:ring-2 focus-within:ring-[#4338CA]/10 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    aria-label="Search skills or mentors"
                    placeholder="What do you want to learn? (e.g. React, Figma, SQL)"
                    className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-[#172033] placeholder:text-[#64748B]/75 focus:outline-none dark:text-white"
                  />
                </div>
                <Button type="submit" size="md" className="shrink-0">
                  Find Mentors
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              {/* Quick Topic Suggestions */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-[#64748B] dark:text-slate-400">Popular:</span>
                {QUICK_TOPICS.map((topic) => (
                  <Link
                    key={topic}
                    to={`/mentors?search=${encodeURIComponent(topic)}`}
                    className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 font-medium text-[#172033] transition-colors hover:border-[#4338CA] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                  >
                    {topic}
                  </Link>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/signup">
                  <Button size="lg">Start Learning Free</Button>
                </Link>
                <Link to="/mentors">
                  <Button variant="outline" size="lg">
                    Browse Mentors
                  </Button>
                </Link>
                <Link to="/skills">
                  <Button variant="ghost" size="lg">
                    Explore Skill Tracks
                  </Button>
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#64748B] dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                  100 starting credits on signup
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                  Milestone &amp; session tracking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                  Verified completion reviews
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_12px_32px_rgba(23,32,51,0.07)] dark:border-slate-800 dark:bg-slate-900">
                <img
                  src="/images/hero-mentorship.jpg"
                  alt="Mentor and learner collaborating together over a laptop and notebook"
                  className="aspect-[16/10] w-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
                />
                <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#F8F9FC] px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/80">
                  <div className="flex items-center gap-2 font-medium text-[#172033] dark:text-slate-200">
                    <span className="h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
                    <span>1:1 Goal-Oriented Mentorship</span>
                  </div>
                  <span className="font-semibold text-[#4338CA] tabular-nums dark:text-indigo-400">
                    {stats.totalMentors ?? '—'} active mentors
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Platform Statistics */}
          <RevealOnScroll className="mt-14">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {statItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.label} className="flex items-center gap-3.5 bg-white p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
                        {item.value}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">{item.label}</p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Explore by Discipline (Real MongoDB Categories) */}
      {categories.length > 0 && (
        <section className="border-b border-[#E5E7EB] bg-[#F8F9FC] py-16 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                    Learning Disciplines
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                    Explore mentorship across disciplines
                  </h2>
                  <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                    Structured 1:1 coaching tracks guided by practitioners working in the field.
                  </p>
                </div>
                <Link to="/skills">
                  <Button variant="outline" size="sm">
                    Browse All Tracks
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <Link key={cat._id} to={`/mentors?category=${cat._id}`}>
                    <Card hover className="flex h-full items-start gap-3.5 bg-white p-5">
                      <SkillDomainIcon categoryName={cat.name} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-[#172033] dark:text-white">
                            {cat.name}
                          </h3>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#64748B]" />
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                          {cat.description}
                        </p>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </RevealOnScroll>
          </div>
        </section>
      )}

      {/* How SkillSwap Works */}
      <section className="bg-white py-16 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                How It Works
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                Built for focused, goal-driven learning
              </h2>
              <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 sm:text-base">
                Every mentorship pairs clear learning objectives with scheduled sessions, milestone
                checklists, and honest peer feedback.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} className="bg-white p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold tracking-widest text-[#64748B] tabular-nums">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold text-[#172033] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
                      {item.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Popular Skills */}
      <section className="border-y border-[#E5E7EB] bg-[#F8F9FC] py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                  Skill Directory
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                  Popular Skills on SkillSwap
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Explore active topics across engineering, design, communication, and business.
                </p>
              </div>
              <Link to="/skills">
                <Button variant="outline" size="sm">
                  View All Skills
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {popularSkills.map((skill) => (
                <Link key={skill.slug} to={`/skills/${skill.slug}`}>
                  <Card hover className="flex h-full flex-col justify-between bg-white p-4">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <SkillDomainIcon
                          categoryName={skill.category?.name}
                          skillName={skill.name}
                          size="sm"
                        />
                        <Badge variant="indigo" className="tabular-nums">
                          {skill.mentorCount} mentor{skill.mentorCount === 1 ? '' : 's'}
                        </Badge>
                      </div>
                      <h3 className="mt-3 font-semibold text-[#172033] dark:text-white">
                        {skill.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-[#4338CA] dark:text-indigo-400">
                        {skill.category?.name || 'General'}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                        {skill.sampleDescription ||
                          'Learn practical techniques with community mentors.'}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Featured Mentors */}
      <section className="bg-white py-16 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                  Mentors
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                  Featured Practitioners
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Highest-rated community mentors available for 1:1 sessions and milestone coaching.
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

      {/* Verified Community Reviews (Genuine database records only) */}
      {featuredReviews.length > 0 && (
        <section className="border-t border-[#E5E7EB] bg-[#F8F9FC] py-16 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="mb-10 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-emerald-400">
                  Verified Mentorship Reviews
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                  Recent feedback from completed mentorships
                </h2>
              </div>
              <div className="grid gap-6 md:grid-cols-3">
                {featuredReviews.map((review) => (
                  <Card key={review._id} className="flex flex-col justify-between bg-white p-6">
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

      {/* Bottom Educational CTA */}
      <section className="border-t border-[#E5E7EB] bg-white py-14 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-8 dark:border-indigo-900/60 dark:bg-slate-900 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-xl font-bold text-[#172033] dark:text-white sm:text-2xl">
                  Ready to share what you know or learn your next skill?
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                  Create your SkillSwap account in minutes with 100 starting community credits.
                </p>
              </div>
              <div className="flex shrink-0 gap-3">
                <Link to="/signup">
                  <Button size="lg">Get Started Free</Button>
                </Link>
                <Link to="/mentors">
                  <Button variant="outline" size="lg">
                    Browse Mentors
                  </Button>
                </Link>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>
    </div>
  );
};
