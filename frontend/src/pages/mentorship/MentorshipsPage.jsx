import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calendar, Handshake, Target } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mentorshipService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

export const MentorshipsPage = () => {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['mentorships', statusFilter],
    queryFn: () => mentorshipService.getAll(statusFilter ? { status: statusFilter } : {}),
  });

  const mentorships = data?.mentorships || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
            My Mentorships
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Manage active and completed mentorships, milestones, and scheduled sessions.
          </p>
        </div>
        <div className="flex gap-2">
          {['', 'Active', 'Completed', 'Cancelled'].map((status) => (
            <button
              key={status || 'all'}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                statusFilter === status
                  ? 'bg-[#4338CA] text-white'
                  : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {status || 'All'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <CardSkeleton count={4} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : mentorships.length === 0 ? (
        <EmptyState
          icon={Handshake}
          illustration="default"
          title="No mentorships found"
          description="Once a mentorship request is accepted, your active mentorship workspace appears here."
          action={
            <Link to="/mentors">
              <Button size="sm">Explore Mentors</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {mentorships.map((m) => {
            const isMentor = m.mentor?._id === user?._id;
            const partner = isMentor ? m.learner : m.mentor;
            const avgGoalProgress =
              m.goals?.length > 0
                ? Math.round(m.goals.reduce((sum, g) => sum + (g.progress || 0), 0) / m.goals.length)
                : null;

            return (
              <Card key={m._id} hover className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={partner?.profileImage} name={partner?.fullName} size="md" />
                      <div>
                        <p className="font-semibold text-[#172033] dark:text-white">
                          {partner?.fullName}
                        </p>
                        <p className="text-xs text-[#64748B] tabular-nums">
                          {isMentor ? 'Your Learner' : 'Your Mentor'} • Started {formatDate(m.startedAt)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_COLORS[m.status]
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">{m.skillName}</Badge>
                    <Badge variant="neutral" className="tabular-nums">
                      <Calendar className="h-3 w-3" />
                      {m.sessions?.length || 0} sessions
                    </Badge>
                    <Badge variant="neutral" className="tabular-nums">
                      <Target className="h-3 w-3" />
                      {m.goals?.length || 0} goals
                    </Badge>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-[#64748B] dark:text-slate-300">
                    {m.learningObjective}
                  </p>

                  {avgGoalProgress !== null && (
                    <div className="mt-4">
                      <div className="mb-1 flex justify-between text-xs tabular-nums">
                        <span className="text-[#64748B]">Goal Progress</span>
                        <span className="font-semibold text-[#4338CA]">{avgGoalProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#4338CA]"
                          style={{ width: `${avgGoalProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <Link
                    to={`/profile/${partner?._id}`}
                    className="text-xs font-medium text-[#64748B] hover:text-[#4338CA]"
                  >
                    View Partner Profile
                  </Link>
                  <Link to={`/mentorships/${m._id}`}>
                    <Button size="sm">
                      Open Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
