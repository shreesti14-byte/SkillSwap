import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Award, Star } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { engagementService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Select, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { CardSkeleton, EmptyState, ErrorState, StarRating } from '../../components/common/States';

const reviewSchema = z.object({
  mentorshipId: z.string().min(1, 'Select a completed mentorship'),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(10, 'Feedback must be at least 10 characters').max(1000),
});

export const ReviewsPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['my-reviews'],
    queryFn: engagementService.getMyReviews,
  });

  const form = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { mentorshipId: '', rating: 5, comment: '' },
  });

  const createMutation = useMutation({
    mutationFn: (vals) => engagementService.createReview(vals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['mentorships'] });
      toast.success('Review submitted! Thank you for sharing feedback.');
      setModalOpen(false);
      form.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const received = data?.received || [];
  const given = data?.given || [];
  const pending = data?.pendingReviewMentorships || [];

  const openReviewModal = (mentorshipId = '') => {
    form.setValue('mentorshipId', mentorshipId || pending[0]?._id || '');
    form.setValue('rating', 5);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        image="/images/mentors-community.jpg"
        imageAlt="Community mentors celebrating feedback"
        eyebrow="Verified Feedback"
        title="Reviews & Feedback"
        subtitle="Rate completed mentorships and view genuine peer reviews earned across finished sessions."
        rightContent={
          pending.length > 0 ? (
            <Button
              onClick={() => openReviewModal()}
              className="bg-white text-[#1C3593] hover:bg-indigo-50"
            >
              <Star className="h-4 w-4 text-[#D97706]" />
              Write Review ({pending.length} pending)
            </Button>
          ) : null
        }
      />

      {isLoading ? (
        <CardSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : (
        <div className="space-y-8">
          {pending.length > 0 && (
            <Card className="border-[#C7D2FE] bg-[#EEF2FF] p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
              <h2 className="text-sm font-semibold text-[#172033] dark:text-indigo-200">
                Completed Mentorships Ready for Review
              </h2>
              <div className="mt-3 flex flex-wrap gap-3">
                {pending.map((m) => (
                  <Button
                    key={m._id}
                    size="sm"
                    variant="outline"
                    onClick={() => openReviewModal(m._id)}
                  >
                    Review {m.mentor?.fullName} ({m.skillName})
                  </Button>
                ))}
              </div>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                <Award className="h-4.5 w-4.5 text-[#4338CA]" />
                Reviews Received ({received.length})
              </h2>
              {received.length === 0 ? (
                <EmptyState
                  illustration="default"
                  title="No reviews received yet"
                  description="Reviews from learners you mentor will appear here."
                />
              ) : (
                received.map((rev) => (
                  <Card key={rev._id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={rev.learner?.profileImage}
                          name={rev.learner?.fullName}
                          size="sm"
                        />
                        <div>
                          <Link
                            to={`/profile/${rev.learner?._id}`}
                            className="text-sm font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                          >
                            {rev.learner?.fullName}
                          </Link>
                          <p className="text-xs text-[#64748B] tabular-nums">
                            {formatDate(rev.createdAt)}
                          </p>
                        </div>
                      </div>
                      <StarRating rating={rev.rating} />
                    </div>
                    <Badge variant="indigo" className="mt-3">
                      {rev.mentorship?.skillName}
                    </Badge>
                    <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300">{rev.comment}</p>
                  </Card>
                ))
              )}
            </section>

            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
                <Star className="h-4.5 w-4.5 text-[#D97706]" />
                Reviews Given ({given.length})
              </h2>
              {given.length === 0 ? (
                <EmptyState
                  illustration="default"
                  title="No reviews submitted yet"
                  description="Once you complete a mentorship as a learner, you can leave a 1–5 star review."
                />
              ) : (
                given.map((rev) => (
                  <Card key={rev._id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={rev.mentor?.profileImage}
                          name={rev.mentor?.fullName}
                          size="sm"
                        />
                        <div>
                          <Link
                            to={`/profile/${rev.mentor?._id}`}
                            className="text-sm font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                          >
                            {rev.mentor?.fullName}
                          </Link>
                          <p className="text-xs text-[#64748B] tabular-nums">
                            {formatDate(rev.createdAt)}
                          </p>
                        </div>
                      </div>
                      <StarRating rating={rev.rating} />
                    </div>
                    <Badge variant="neutral" className="mt-3">
                      {rev.mentorship?.skillName}
                    </Badge>
                    <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300">{rev.comment}</p>
                  </Card>
                ))
              )}
            </section>
          </div>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Submit Mentor Review">
        <form
          onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4"
        >
          <Select
            label="Completed Mentorship"
            required
            error={form.formState.errors.mentorshipId?.message}
            {...form.register('mentorshipId')}
          >
            <option value="">Select mentorship...</option>
            {pending.map((m) => (
              <option key={m._id} value={m._id}>
                {m.mentor?.fullName} — {m.skillName}
              </option>
            ))}
          </Select>

          <Select label="Rating" required {...form.register('rating')}>
            <option value="5">5 Stars — Outstanding Mentor</option>
            <option value="4">4 Stars — Very Helpful</option>
            <option value="3">3 Stars — Good</option>
            <option value="2">2 Stars — Needs Improvement</option>
            <option value="1">1 Star — Poor Experience</option>
          </Select>

          <Textarea
            label="Feedback"
            rows={4}
            required
            placeholder="Describe how your mentor helped you grow..."
            error={form.formState.errors.comment?.message}
            {...form.register('comment')}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
