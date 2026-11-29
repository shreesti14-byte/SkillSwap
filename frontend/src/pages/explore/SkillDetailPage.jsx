import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, ExternalLink, Users } from 'lucide-react';
import { skillService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { CardSkeleton, EmptyState, ErrorState, StarRating } from '../../components/common/States';

export const SkillDetailPage = () => {
  const { slug } = useParams();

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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/skills"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Skills
      </Link>

      <Card className="mb-8 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <Badge variant="violet" className="mb-2">
              {skill?.category?.name || 'Skill Track'}
            </Badge>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              {skill?.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              {skill?.description ||
                skill?.category?.description ||
                'Connect with mentors teaching this skill or find peers learning alongside you.'}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-center dark:bg-indigo-950/50">
              <p className="text-xl font-bold text-indigo-700 dark:text-indigo-300">
                {mentors.length}
              </p>
              <p className="text-xs text-indigo-600 dark:text-indigo-400">Mentors</p>
            </div>
            <div className="rounded-xl bg-violet-50 px-4 py-2.5 text-center dark:bg-violet-950/50">
              <p className="text-xl font-bold text-violet-700 dark:text-violet-300">
                {learners.length}
              </p>
              <p className="text-xs text-violet-600 dark:text-violet-400">Learners</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="space-y-8">
        {/* Mentors Teaching This Skill */}
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-indigo-600" />
            Mentors Teaching {skill?.name}
          </h2>
          {mentors.length === 0 ? (
            <EmptyState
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
                          className="block truncate font-semibold text-slate-900 hover:text-indigo-600 dark:text-white"
                        >
                          {entry.user.fullName}
                        </Link>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {entry.user.professionOrEducation}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                      {entry.description || entry.user.headline}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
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
                        View Profile & Request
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
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <BookOpen className="h-5 w-5 text-violet-600" />
            Community Learning Resources
          </h2>
          {resources.length === 0 ? (
            <EmptyState
              title="No shared resources yet"
              description="Mentors and learners can share helpful links and guides on the Resources page."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {resources.map((res) => (
                <Card key={res._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">{res.title}</h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
                      className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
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
