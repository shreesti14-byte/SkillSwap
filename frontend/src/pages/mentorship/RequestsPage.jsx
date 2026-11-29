import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, GitPullRequest, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { requestService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const TABS = [
  { id: 'incoming', label: 'Incoming Requests' },
  { id: 'sent', label: 'Sent Requests' },
  { id: 'Accepted', label: 'Accepted' },
  { id: 'Rejected', label: 'Rejected' },
  { id: 'Cancelled', label: 'Cancelled' },
];

export const RequestsPage = () => {
  const [activeTab, setActiveTab] = useState('incoming');
  const [confirmState, setConfirmState] = useState(null);
  const toast = useToast();
  const queryClient = useQueryClient();

  const {
    data: receivedData,
    isLoading: recLoading,
    isError: recError,
    error: recErrObj,
    refetch: refetchRec,
  } = useQuery({
    queryKey: ['requests-received'],
    queryFn: () => requestService.getReceived(),
  });

  const {
    data: sentData,
    isLoading: sentLoading,
    isError: sentError,
    error: sentErrObj,
    refetch: refetchSent,
  } = useQuery({
    queryKey: ['requests-sent'],
    queryFn: () => requestService.getSent(),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['requests-received'] });
    queryClient.invalidateQueries({ queryKey: ['requests-sent'] });
    queryClient.invalidateQueries({ queryKey: ['mentorships'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const acceptMutation = useMutation({
    mutationFn: (id) => requestService.accept(id),
    onSuccess: () => {
      invalidateAll();
      toast.success('Request accepted! Active mentorship created.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => requestService.reject(id),
    onSuccess: () => {
      invalidateAll();
      toast.info('Mentorship request rejected.');
      setConfirmState(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => requestService.cancel(id),
    onSuccess: () => {
      invalidateAll();
      toast.info('Mentorship request cancelled.');
      setConfirmState(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const received = receivedData?.requests || [];
  const sent = sentData?.requests || [];

  const filteredList = useMemo(() => {
    if (activeTab === 'incoming') {
      return received.map((r) => ({ ...r, direction: 'incoming' }));
    }
    if (activeTab === 'sent') {
      return sent.map((r) => ({ ...r, direction: 'sent' }));
    }
    const combined = [
      ...received.map((r) => ({ ...r, direction: 'incoming' })),
      ...sent.map((r) => ({ ...r, direction: 'sent' })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return combined.filter((r) => r.status === activeTab);
  }, [activeTab, received, sent]);

  const isLoading = recLoading || sentLoading;
  const isError = recError || sentError;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mentorship Requests</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review incoming requests from learners and track requests you have sent.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <CardSkeleton count={3} />
      ) : isError ? (
        <ErrorState
          description={getErrorMessage(recErrObj || sentErrObj)}
          onRetry={() => {
            refetchRec();
            refetchSent();
          }}
        />
      ) : filteredList.length === 0 ? (
        <EmptyState
          icon={GitPullRequest}
          title={`No ${activeTab.toLowerCase()} requests`}
          description={
            activeTab === 'sent'
              ? 'Explore mentors and send your first mentorship request.'
              : 'Requests matching this status will appear here.'
          }
          action={
            activeTab === 'sent' ? (
              <Link to="/mentors">
                <Button size="sm">Explore Mentors</Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredList.map((req) => {
            const isIncoming = req.direction === 'incoming';
            const otherUser = isIncoming ? req.sender : req.receiver;

            return (
              <Card key={`${req._id}-${req.direction}`} className="p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex items-start gap-3.5">
                    <Avatar src={otherUser?.profileImage} name={otherUser?.fullName} size="md" />
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/profile/${otherUser?._id}`}
                          className="text-base font-semibold text-slate-900 hover:text-indigo-600 dark:text-white"
                        >
                          {otherUser?.fullName}
                        </Link>
                        <Badge variant="neutral">
                          {isIncoming ? 'Incoming' : 'Sent'}
                        </Badge>
                        <Badge variant="indigo">{req.skillName}</Badge>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            STATUS_COLORS[req.status]
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {otherUser?.headline || otherUser?.professionOrEducation} • Requested{' '}
                        {formatDate(req.createdAt)}
                      </p>

                      <div className="mt-2 space-y-1.5 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Learning Objective
                        </p>
                        <p className="text-slate-800 dark:text-slate-200">{req.learningObjective}</p>
                        <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Message
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">{req.message}</p>
                        {req.preferredSchedule && (
                          <p className="pt-1 text-xs text-slate-500">
                            Preferred schedule: {req.preferredSchedule}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to={`/profile/${otherUser?._id}`}>
                      <Button variant="outline" size="sm">
                        View Profile
                      </Button>
                    </Link>

                    {isIncoming && req.status === 'Pending' && (
                      <>
                        <Button
                          size="sm"
                          loading={acceptMutation.isPending}
                          onClick={() => acceptMutation.mutate(req._id)}
                        >
                          <Check className="h-4 w-4" />
                          Accept
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setConfirmState({ type: 'reject', request: req })}
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </Button>
                      </>
                    )}

                    {!isIncoming && req.status === 'Pending' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmState({ type: 'cancel', request: req })}
                      >
                        Cancel Request
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={() => {
          if (confirmState.type === 'reject') {
            rejectMutation.mutate(confirmState.request._id);
          } else {
            cancelMutation.mutate(confirmState.request._id);
          }
        }}
        loading={rejectMutation.isPending || cancelMutation.isPending}
        title={
          confirmState?.type === 'reject'
            ? 'Reject mentorship request?'
            : 'Cancel mentorship request?'
        }
        description={
          confirmState?.type === 'reject'
            ? `Decline ${confirmState?.request?.sender?.fullName}'s request for ${confirmState?.request?.skillName}?`
            : `Withdraw your request to ${confirmState?.request?.receiver?.fullName} for ${confirmState?.request?.skillName}?`
        }
        confirmLabel={confirmState?.type === 'reject' ? 'Reject' : 'Cancel Request'}
      />
    </div>
  );
};
