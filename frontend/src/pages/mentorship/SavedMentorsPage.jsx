import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { engagementService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/common/Button';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';
import { MentorCard } from '../../components/mentors/MentorCard';

export const SavedMentorsPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['saved-mentors'],
    queryFn: engagementService.getSavedMentors,
  });

  const removeMutation = useMutation({
    mutationFn: (mentorId) => engagementService.removeSavedMentor(mentorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-mentors'] });
      toast.info('Mentor removed from bookmarks.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const mentors = data?.mentors || [];

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        image="/images/mentors-community.jpg"
        imageAlt="Mentors collaborating together"
        eyebrow="Saved Shortlist"
        title="Saved Mentors"
        subtitle="Practitioners you have bookmarked for upcoming learning goals and 1:1 sessions."
        rightContent={
          <Link to="/mentors">
            <Button className="bg-white text-[#1C3593] hover:bg-indigo-50">
              Browse More Mentors
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <CardSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : mentors.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          illustration="default"
          title="No saved mentors yet"
          description="Bookmark mentors while browsing to keep track of practitioners you want to learn from."
          action={
            <Link to="/mentors">
              <Button size="sm">Explore Mentors</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {mentors.map((mentor, idx) => (
            <RevealOnScroll key={mentor._id} delay={Math.min(idx * 60, 240)}>
              <MentorCard
                mentor={mentor}
                isSaved
                saving={removeMutation.isPending}
                onToggleSave={(id) => removeMutation.mutate(id)}
              />
            </RevealOnScroll>
          ))}
        </div>
      )}
    </div>
  );
};
