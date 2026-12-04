import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { engagementService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/constants';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

export const NotificationsPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: engagementService.getNotifications,
  });

  const markOneMutation = useMutation({
    mutationFn: (id) => engagementService.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const markAllMutation = useMutation({
    mutationFn: engagementService.markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('All notifications marked as read.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        livePulse={unreadCount > 0}
        image="/images/login-workspace.jpg"
        imageAlt="Study desk workspace"
        eyebrow="Activity Feed"
        title="Notifications"
        subtitle={`Stay updated on requests, 1:1 sessions, milestone checks, and new reviews (${unreadCount} unread).`}
        rightContent={
          unreadCount > 0 ? (
            <Button
              size="sm"
              loading={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
              className="bg-white text-[#1C3593] hover:bg-indigo-50"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </Button>
          ) : null
        }
      />

      {isLoading ? (
        <CardSkeleton count={3} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          illustration="default"
          title="No notifications"
          description="You will be notified here when requests, sessions, or reviews arrive."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n._id}
              className={`p-4 transition-colors ${
                !n.isRead
                  ? 'border-[#C7D2FE] bg-[#EEF2FF]/60 dark:border-indigo-900/60 dark:bg-indigo-950/25'
                  : ''
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {!n.isRead ? (
                    <Circle className="mt-1.5 h-2.5 w-2.5 shrink-0 fill-[#4338CA] text-[#4338CA]" />
                  ) : (
                    <div className="mt-1.5 h-2.5 w-2.5 shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold text-[#172033] dark:text-white">{n.title}</p>
                    <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-300">
                      {n.message}
                    </p>
                    <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
                      {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.link && (
                    <Link to={n.link}>
                      <Button size="sm" variant="outline">
                        Open
                      </Button>
                    </Link>
                  )}
                  {!n.isRead && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markOneMutation.mutate(n._id)}
                    >
                      Mark read
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
