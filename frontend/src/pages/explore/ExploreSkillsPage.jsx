import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Search, Users } from 'lucide-react';
import { skillService } from '../../services/skillSwapService';
import { useDebounce } from '../../hooks/useDebounce';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';
import { getErrorMessage } from '../../services/api';

export const ExploreSkillsPage = () => {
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Explore Skills & Categories
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Browse skills offered and requested across our professional mentorship community.
        </p>
      </div>

      {/* Category Pills & Search */}
      <Card className="mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search skills like React, AWS, SQL, Figma..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Showing {skills.length} skill topic{skills.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === ''
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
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
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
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
          title="No skills found"
          description="Try clearing your search or switching skill categories."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <Link key={skill.slug} to={`/skills/${skill.slug}`}>
              <Card hover className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {skill.name}
                    </h2>
                    <Badge variant="violet">{skill.category?.name || 'Skill'}</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                    {skill.sampleDescription ||
                      'Explore mentors and learners practicing this skill on SkillSwap.'}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                  <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400">
                      <Users className="h-3.5 w-3.5" />
                      {skill.mentorCount} mentor{skill.mentorCount === 1 ? '' : 's'}
                    </span>
                    <span>{skill.learnerCount} learning</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
