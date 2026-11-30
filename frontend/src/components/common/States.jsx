import { AlertCircle, ChevronLeft, ChevronRight, Inbox, RefreshCw, Star } from 'lucide-react';
import { Button } from './Button';
import { EmptyStateIllustration } from '../brand/Illustrations';

export const Skeleton = ({ className = '' }) => (
  <div
    className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
  />
);

export const CardSkeleton = ({ count = 6 }) => (
  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
        <div className="mt-4 flex gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      </div>
    ))}
  </div>
);

export const EmptyState = ({
  icon: Icon = Inbox,
  illustration,
  title = 'Nothing here yet',
  description = 'Check back later or adjust your filters.',
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/60">
    {illustration ? (
      <div className="mb-3">
        <EmptyStateIllustration variant={illustration} />
      </div>
    ) : (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400">
        <Icon className="h-6 w-6" />
      </div>
    )}
    <h3 className="text-base font-semibold text-[#172033] dark:text-white">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-[#64748B] dark:text-slate-400">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({
  title = 'Could not load data',
  description = 'An unexpected error occurred while fetching this information.',
  onRetry,
}) => (
  <div
    role="alert"
    className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center dark:border-rose-900/50 dark:bg-rose-950/20"
  >
    <AlertCircle className="mb-3 h-10 w-10 text-rose-600" />
    <h3 className="text-base font-semibold text-[#172033] dark:text-white">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-[#64748B] dark:text-slate-400">{description}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
        <RefreshCw className="h-3.5 w-3.5" />
        Try again
      </Button>
    )}
  </div>
);

export const StarRating = ({ rating = 0, totalReviews, size = 'sm' }) => {
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const rounded = Math.round(rating * 10) / 10;
  return (
    <div className="inline-flex items-center gap-1.5 tabular-nums">
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rounded} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconClass} ${
              star <= Math.round(rating)
                ? 'fill-[#D97706] text-[#D97706]'
                : 'text-slate-300 dark:text-slate-600'
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-[#172033] dark:text-slate-200">
        {rounded > 0 ? rounded.toFixed(1) : 'New'}
      </span>
      {typeof totalReviews === 'number' && totalReviews > 0 && (
        <span className="text-xs text-[#64748B] dark:text-slate-400">({totalReviews})</span>
      )}
    </div>
  );
};

export const Pagination = ({ page, totalPages, onPageChange }) => {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex items-center justify-center gap-2"
    >
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </Button>
      <span className="px-3 text-sm font-medium text-[#64748B] tabular-nums dark:text-slate-400">
        Page {page} of {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </Button>
    </nav>
  );
};
