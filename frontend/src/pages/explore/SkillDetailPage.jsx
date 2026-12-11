import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, ExternalLink, Users } from 'lucide-react';
import { skillService } from '../../services/skillSwapService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { AnimatedCounter, RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState, StarRating } from '../../components/common/States';
import { SkillDomainIcon } from '../../components/brand/SkillVisuals';

export const SkillDetailPage = () => {
  const { slug } = useParams();
  const { isAuthenticated, isAdmin } = useAuth();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['skill-detail', slug],
    queryFn: () => skillService.getSkillDetail(slug),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <CardSkeleton count={3} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      </div>
    );
  }

  const skill = data?.skill;
  const mentors = skill?.mentors || [];
  const learners = skill?.learners || [];
  const resources = skill?.resources || [];

  return (
    <div className={isAuthenticated ? '' : 'mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8'}>
      <Link
        to="/skills"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#4338CA] dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Skills
      </Link>

      <div className="relative mb-8 overflow-hidden rounded-[24px] bg-[#13256B] p-6 text-white shadow-[0_16px_42px_rgba(19,37,107,0.16)] sm:p-8">
        <img
          src="/images/skills-workshop.jpg"
          alt="Hands working on wireframes and study notebooks"
          className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F1B4C]/92 via-[#172768]/85 to-[#1C3593]/65"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-white/95 p-1 shadow-md">
              <SkillDomainIcon categoryName={skill?.category?.name} skillName={skill?.name} size="lg" />
            </div>
            <div>
              <span className="mb-2 inline-flex rounded-full border border-white/25 bg-white/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-100 backdrop-blur-md">
                {skill?.category?.name || 'Skill Track'}
              </span>
              <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                {skill?.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100/90">
                {skill?.description ||
                  skill?.category?.description ||
                  'Connect with mentors teaching this skill or find peers learning alongside you.'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-2xl border border-white/20 bg-white/15 px-5 py-3 text-center backdrop-blur-md">
              <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                <AnimatedCounter value={mentors.length} />
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
                Mentors
              </p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-center backdrop-blur-md">
              <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                <AnimatedCounter value={learners.length} />
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
                Learners
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* Mentors Teaching This Skill */}
        <section>
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-[#172033] dark:text-white">
            <Users className="h-5 w-5 text-[#4338CA]" />
            Mentors Teaching {skill?.name}
          </h2>
          {mentors.length === 0 ? (
            <EmptyState
              illustration="default"
              title="No mentors listed yet"
              description="Be the first to add this skill under My Skills if you can mentor others!"
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {mentors.map((entry) => (
                <Card key={entry._id} hover className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-3">
                      <Avatar src={entry.user.profileImage} name={entry.user.fullName} size="md" />
                      <div className="min-w-0">
                        <Link
                          to={`/profile/${entry.user._id}`}
                          className="block truncate font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                        >
                          {entry.user.fullName}
                        </Link>
                        <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                          {entry.user.professionOrEducation}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-[#64748B] dark:text-slate-300">
                      {entry.description || entry.user.headline}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <StarRating
                        rating={entry.user.averageRating}
                        totalReviews={entry.user.totalReviews}
                      />
                      <Badge variant="indigo" className="capitalize">
                        {entry.proficiencyLevel} • {entry.yearsOfExperience}y
                      </Badge>
                    </div>
                    <Link to={`/profile/${entry.user._id}`} className="mt-3 block">
                      <Button size="sm" className="w-full">
                        {isAdmin ? 'View Profile' : 'View Profile & Request'}
                      </Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Related Learning Resources */}
        <section>
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-[#172033] dark:text-white">
            <BookOpen className="h-5 w-5 text-[#4338CA]" />
            Community Learning Resources
          </h2>
          {resources.length === 0 ? (
            <EmptyState
              illustration="default"
              title="No shared resources yet"
              description="Mentors and learners can share helpful links and guides on the Resources page."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {resources.map((res) => (
                <Card key={res._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[#172033] dark:text-white">{res.title}</h3>
                      <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                        {res.description}
                      </p>
                    </div>
                    <Badge variant="neutral" className="capitalize">
                      {res.resourceType}
                    </Badge>
                  </div>
                  {res.url && (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline dark:text-indigo-400"
                    >
                      Open Resource
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
