import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Compass,
  Handshake,
  Search,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { skillService, userService } from '../../services/skillSwapService';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { CardSkeleton } from '../../components/common/States';
import { MentorCard } from '../../components/mentors/MentorCard';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose your mentorship mode',
    description:
      'Join as a Mentor, a Learner, or Both. No forced reciprocal trades—teach freely or focus purely on learning.',
    icon: Users,
  },
  {
    step: '02',
    title: 'Discover aligned mentors',
    description:
      'Search by skill, category, availability, experience level, or get transparent rule-based mentor matches.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'Request, schedule & grow',
    description:
      'Send tailored learning objectives, book 1:1 sessions, track milestones, share resources, and leave feedback.',
    icon: CalendarCheck,
  },
];

const DEMO_TESTIMONIALS = [
  {
    name: 'Aisha P. (Demo User)',
    role: 'Junior Frontend Developer',
    quote:
      'Being able to request React mentorship without having to trade a skill in return removed the barrier for me. My mentor helped me ship my first production dashboard.',
  },
  {
    name: 'Marcus C. (Demo Mentor)',
    role: 'Staff Software Engineer',
    quote:
      'SkillSwap makes it effortless to share my Wednesday evening slots, review learning objectives upfront, and guide motivated builders.',
  },
  {
    name: 'Priya N. (Demo Mentor + Learner)',
    role: 'Cloud Architect',
    quote:
      'I teach AWS and Kubernetes to frontend devs while learning applied Machine Learning from a principal scientist—all in one workspace.',
  },
];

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

  const stats = statsData?.stats || {};
  const featuredMentors = mentorsData?.users || [];
  const popularSkills = (skillsData?.skills || []).slice(0, 8);

  const handleSearch = (e) => {
    e.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/mentors?search=${encodeURIComponent(query)}` : '/mentors');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="indigo" className="mb-5 px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Community Skill Exchange & Professional Mentorship
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
              Learn together.{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Grow together.
              </span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Connect with experienced practitioners to master real-world technical and career skills—or mentor others on your own schedule. No forced skill trades required.
            </p>

            {/* Search Skills Bar */}
            <form
              onSubmit={handleSearch}
              className="mx-auto mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search React, System Design, Figma, AWS..."
                  className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                />
              </div>
              <Button type="submit" size="md" className="shrink-0">
                Find Mentors
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to="/signup">
                <Button size="lg">Start Free Account</Button>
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
          </div>

          {/* Platform Statistics */}
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Active Members', value: stats.totalUsers ?? '16+', icon: Users },
              { label: 'Verified Mentors', value: stats.totalMentors ?? '10+', icon: Handshake },
              { label: 'Skills Listed', value: stats.totalSkills ?? '40+', icon: BookOpen },
              { label: 'Completed Mentorships', value: stats.completedMentorships ?? '7+', icon: Target },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label} className="p-4 text-center">
                  <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{item.value}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How SkillSwap Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            How SkillSwap Works
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            Structured mentorship designed for clarity, accountability, and mutual growth.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold tracking-widest text-slate-400">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Popular Skills */}
      <section className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                Popular Skills on SkillSwap
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Explore active topics with mentors ready to guide you.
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
                <Card hover className="h-full p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{skill.name}</h3>
                    <Badge variant="indigo">{skill.mentorCount} mentors</Badge>
                  </div>
                  <p className="mt-1 text-xs text-violet-600 dark:text-violet-400">
                    {skill.category?.name || 'General'}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {skill.sampleDescription || 'Learn practical techniques with community mentors.'}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Mentors */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Featured Mentors
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Top-rated practitioners sharing real-world industry expertise.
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
      </section>

      {/* Testimonials (Demo Content) */}
      <section className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <Badge variant="neutral" className="mb-2">
              Demo Community Stories
            </Badge>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Built for Modern Mentorship
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {DEMO_TESTIMONIALS.map((item) => (
              <Card key={item.name} className="flex flex-col justify-between p-6">
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  "{item.quote}"
                </p>
                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
