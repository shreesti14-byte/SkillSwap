import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calendar, Handshake, MessageSquare, Target } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { mentorshipService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

export const MentorshipsPage = () => {
  const { user } = useAuth();
  const { openChatWithUser } = useChat();
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['mentorships', statusFilter],
    queryFn: () => mentorshipService.getAll(statusFilter ? { status: statusFilter } : {}),
  });

  const mentorships = data?.mentorships || [];

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        livePulse
        image="/images/hero-mentorship.jpg"
        imageAlt="Mentor and learner working on milestones"
        eyebrow="Collaboration Workspace"
        title="My Mentorships"
        subtitle="Track active 1:1 mentorships, weekly milestones, shared resources, and session progress."
        rightContent={
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/20 bg-white/10 p-1.5 backdrop-blur-md">
            {['', 'Active', 'Completed', 'Cancelled'].map((status) => (
              <button
                key={status || 'all'}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                  statusFilter === status
                    ? 'bg-white text-[#1C3593] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {status || 'All'}
              </button>
            ))}
          </div>
        }
      />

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
          {mentorships.map((m, idx) => {
            const isMentor = m.mentor?._id === user?._id;
            const partner = isMentor ? m.learner : m.mentor;
            const avgGoalProgress =
              m.goals?.length > 0
                ? Math.round(m.goals.reduce((sum, g) => sum + (g.progress || 0), 0) / m.goals.length)
                : null;

            return (
              <RevealOnScroll key={m._id} delay={Math.min(idx * 60, 240)}>
              <Card hover className="flex h-full flex-col justify-between p-5">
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
                    <Badge variant="indigo">
                      {m.skillName &&
                      (m.skillName === m.mentor?.headline ||
                        m.skillName === m.mentor?.professionOrEducation)
                        ? '1:1 Mentorship'
                        : m.skillName}
                    </Badge>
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

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <Link
                    to={`/profile/${partner?._id}`}
                    className="text-xs font-medium text-[#64748B] hover:text-[#4338CA]"
                  >
                    View Partner Profile
                  </Link>
                  <div className="flex items-center gap-2">
                    {partner?._id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openChatWithUser(partner._id)}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat
                      </Button>
                    )}
                    <Link to={`/mentorships/${m._id}`}>
                      <Button size="sm">
                        Open Workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
              </RevealOnScroll>
            );
          })}
        </div>
      )}
    </div>
  );
};
