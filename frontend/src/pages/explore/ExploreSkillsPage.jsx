import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Search, Users } from 'lucide-react';
import { skillService } from '../../services/skillSwapService';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';
import { SkillDomainIcon, SkillDomainVisualBanner } from '../../components/brand/SkillVisuals';
import { getErrorMessage } from '../../services/api';

export const ExploreSkillsPage = () => {
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
  });

  const { data: skillsData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['skills-catalog', selectedCategory, debouncedSearch],
    queryFn: () =>
      skillService.getSkills({
        grouped: 'true',
        category: selectedCategory,
        search: debouncedSearch,
      }),
  });

  const categories = categoriesData?.categories || [];
  const skills = useMemo(() => skillsData?.skills || [], [skillsData]);

  return (
    <div className={isAuthenticated ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8'}>
      <PageHeroBanner
        image="/images/skills-workshop.jpg"
        imageAlt="Hands reviewing wireframes and notebooks on an oak desk"
        eyebrow="Skill Catalog"
        title="Explore Skills & Tracks"
        subtitle="Browse hands-on mentorship tracks across engineering, UI/UX design, cloud architecture, data, and communication."
        rightContent={
          <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-md">
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold tabular-nums text-white">
                {skills.length}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
                Active Tracks
              </p>
            </div>
          </div>
        }
        className="mb-6"
      />

      {/* Category Pills & Search */}
      <Card className="mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search skills"
              placeholder="Search skills like React, AWS, SQL, Figma..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-sm text-[#172033] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <span className="text-xs font-medium text-[#64748B] tabular-nums dark:text-slate-400">
            Showing {skills.length} skill topic{skills.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === ''
                ? 'bg-[#4338CA] text-white'
                : 'border border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => setSelectedCategory(cat._id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat._id
                  ? 'bg-[#4338CA] text-white'
                  : 'border border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </Card>

      {isLoading ? (
        <CardSkeleton count={6} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : skills.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          illustration="default"
          title="No skills found"
          description="Try clearing your search or switching skill categories."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill, idx) => (
            <RevealOnScroll key={skill.slug} delay={Math.min(idx * 45, 240)}>
              <Link to={`/skills/${skill.slug}`} className="block h-full">
                <Card hover className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <SkillDomainIcon
                        categoryName={skill.category?.name}
                        skillName={skill.name}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-bold text-[#172033] dark:text-white">
                          {skill.name}
                        </h2>
                        <Badge variant="indigo" className="mt-1">
                          {skill.category?.name || 'Skill'}
                        </Badge>
                      </div>
                    </div>
                    <SkillDomainVisualBanner
                      categoryName={skill.category?.name}
                      skillName={skill.name}
                    />
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-[#64748B] dark:text-slate-400">
                    {skill.sampleDescription ||
                      'Explore mentors and learners practicing this skill on SkillSwap.'}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-3.5 text-xs dark:border-slate-800">
                  <div className="flex items-center gap-3 text-[#64748B] tabular-nums dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#4338CA] dark:text-indigo-400">
                      <Users className="h-3.5 w-3.5" />
                      {skill.mentorCount} mentor{skill.mentorCount === 1 ? '' : 's'}
                    </span>
                    <span>{skill.learnerCount} learning</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-[#172033] dark:text-slate-300">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Card>
            </Link>
            </RevealOnScroll>
          ))}
        </div>
      )}
    </div>
  );
};
