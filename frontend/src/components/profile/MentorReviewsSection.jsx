import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MessageSquareQuote, ShieldCheck, Star } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { engagementService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/constants';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Textarea } from '../common/FormControls';
import { EmptyState, StarRating } from '../common/States';

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(10, 'Write at least 10 characters of feedback').max(1000),
});

export const MentorReviewsSection = ({ profile, userId }) => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [showReviewForm, setShowReviewForm] = useState(false);

  const reviews = profile.reviews || [];
  const totalReviews = reviews.length;
  const avgRating = Number(profile.averageRating || 0);
  const eligibleMentorship = profile.eligibleReviewMentorship;

  const breakdown = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (profile.ratingBreakdown) {
      [5, 4, 3, 2, 1].forEach((s) => {
        counts[s] = Number(profile.ratingBreakdown[s] || 0);
      });
    } else {
      reviews.forEach((r) => {
        const star = Math.round(Number(r.rating));
        if (counts[star] !== undefined) counts[star] += 1;
      });
    }
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      pct: totalReviews > 0 ? Math.round((counts[star] / totalReviews) * 100) : 0,
    }));
  }, [profile.ratingBreakdown, reviews, totalReviews]);

  const form = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const selectedRating = Number(form.watch('rating') || 5);

  const reviewMutation = useMutation({
    mutationFn: (vals) =>
      engagementService.createReview({
        mentorshipId: eligibleMentorship._id,
        rating: vals.rating,
        comment: vals.comment,
      }),
    onSuccess: () => {
      toast.success('Review submitted! Thank you for sharing your experience.');
      queryClient.invalidateQueries({ queryKey: ['user-profile', userId] });
      queryClient.invalidateQueries({ queryKey: ['my-reviews'] });
      setShowReviewForm(false);
      form.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <Card id="reviews" className="scroll-mt-24 p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#172033] dark:text-white">
            <MessageSquareQuote className="h-5 w-5 text-[#D97706]" />
            Verified Reviews &amp; Ratings ({totalReviews})
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Reviews can only be submitted by learners after completing a mentorship session.
          </p>
        </div>

        {eligibleMentorship && !profile.isDemo && (
          <Button
            size="sm"
            variant={showReviewForm ? 'outline' : 'primary'}
            onClick={() => setShowReviewForm((prev) => !prev)}
          >
            <Star className="h-3.5 w-3.5" />
            {showReviewForm ? 'Close Review Form' : 'Write a Review'}
          </Button>
        )}
      </div>

      {/* Eligible Completed-Session Review Form */}
      {showReviewForm && eligibleMentorship && (
        <form
          onSubmit={form.handleSubmit((vals) => reviewMutation.mutate(vals))}
          className="mb-6 rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF]/50 p-4 space-y-3 dark:border-indigo-900/60 dark:bg-indigo-950/30"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#4338CA] dark:text-indigo-300">
              <ShieldCheck className="h-4 w-4" />
              Verified mentorship: {eligibleMentorship.skillName}
            </p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => form.setValue('rating', star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-0.5 cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 transition-colors ${
                      star <= selectedRating
                        ? 'fill-[#D97706] text-[#D97706]'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <Textarea
            label="Your Feedback"
            rows={3}
            required
            placeholder="Share what you learned, the mentor's teaching style, and how the session helped you..."
            error={form.formState.errors.comment?.message}
            {...form.register('comment')}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowReviewForm(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={reviewMutation.isPending}>
              Submit Verified Review
            </Button>
          </div>
        </form>
      )}

      {/* Rating Summary + Breakdown Bars */}
      <div className="mb-6 grid gap-5 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC]/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-col items-center justify-center border-b border-[#E5E7EB] pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4 dark:border-slate-800">
          <p className="font-display text-4xl font-extrabold text-[#172033] tabular-nums dark:text-white">
            {totalReviews > 0 ? avgRating.toFixed(1) : '—'}
          </p>
          <div className="mt-1.5">
            <StarRating rating={avgRating} size="md" />
          </div>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-slate-400">
            {totalReviews} verified review{totalReviews === 1 ? '' : 's'}
          </p>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          {breakdown.map((row) => (
            <div key={row.star} className="flex items-center gap-3 text-xs">
              <span className="flex w-11 shrink-0 items-center gap-1 font-medium text-[#172033] tabular-nums dark:text-slate-200">
                {row.star}
                <Star className="h-3 w-3 fill-[#D97706] text-[#D97706]" />
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#D97706] transition-all duration-500"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
              <span className="w-8 text-right text-[#64748B] tabular-nums dark:text-slate-400">
                {row.count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Review Cards */}
      {reviews.length === 0 ? (
        <EmptyState
          illustration="default"
          title="No verified reviews yet"
          description="Reviews appear here only after learners complete a mentorship session with this mentor."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 transition-colors hover:border-[#C7D2FE] dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={review.learner?.profileImage}
                    name={review.learner?.fullName}
                    size="md"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#172033] dark:text-white">
                        {review.learner?.fullName || 'Verified Learner'}
                      </p>
                      {review.mentorship?.skillName && (
                        <Badge variant="indigo">{review.mentorship.skillName}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      {review.learner?.headline ? `${review.learner.headline} • ` : ''}
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                </div>
                <StarRating rating={review.rating} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#172033]/85 dark:text-slate-300">
                “{review.comment}”
              </p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
