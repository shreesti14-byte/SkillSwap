import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { engagementService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/common/Button';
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
      <div>
        <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
          Saved Mentors
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Mentors you have bookmarked for future learning goals.
        </p>
      </div>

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
          {mentors.map((mentor) => (
            <MentorCard
              key={mentor._id}
              mentor={mentor}
              isSaved
              saving={removeMutation.isPending}
              onToggleSave={(id) => removeMutation.mutate(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
