import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, GitPullRequest, MessageSquare, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { requestService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const ALL_TABS = [
  { id: 'incoming', label: 'Incoming Pending' },
  { id: 'sent', label: 'Sent Pending' },
  { id: 'Accepted', label: 'Accepted' },
  { id: 'Rejected', label: 'Rejected' },
  { id: 'Cancelled', label: 'Cancelled' },
];

const LEARNER_TABS = [
  { id: 'sent', label: 'Sent Pending' },
  { id: 'Accepted', label: 'Accepted by Mentor' },
  { id: 'Rejected', label: 'Declined' },
  { id: 'Cancelled', label: 'Cancelled' },
];

export const RequestsPage = () => {
  const { user } = useAuth();
  const isLearnerOnly = user?.mode === 'learner';
  const tabs = isLearnerOnly ? LEARNER_TABS : ALL_TABS;

  const [activeTab, setActiveTab] = useState(isLearnerOnly ? 'sent' : 'incoming');
  const [confirmState, setConfirmState] = useState(null);
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [acceptNote, setAcceptNote] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isLearnerOnly && activeTab === 'incoming') {
      setActiveTab('sent');
    }
  }, [isLearnerOnly, activeTab]);

  const {
    data: receivedData,
    isLoading: recLoading,
    isError: recError,
    error: recErrObj,
    refetch: refetchRec,
  } = useQuery({
    queryKey: ['requests-received'],
    queryFn: () => requestService.getReceived(),
    enabled: !isLearnerOnly,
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
    mutationFn: ({ id, responseMessage }) => requestService.accept(id, responseMessage),
    onSuccess: () => {
      invalidateAll();
      toast.success('Mentee accepted! Mentorship workspace created.');
      setAcceptTarget(null);
      setAcceptNote('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, responseMessage }) => requestService.reject(id, responseMessage),
    onSuccess: () => {
      invalidateAll();
      toast.info('Mentorship request declined.');
      setConfirmState(null);
      setRejectNote('');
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

  const received = isLearnerOnly ? [] : receivedData?.requests || [];
  const sent = sentData?.requests || [];

  const counts = useMemo(() => {
    const combined = [...received, ...sent];
    return {
      incoming: received.filter((r) => r.status === 'Pending').length,
      sent: sent.filter((r) => r.status === 'Pending').length,
      Accepted: combined.filter((r) => r.status === 'Accepted').length,
      Rejected: combined.filter((r) => r.status === 'Rejected').length,
      Cancelled: combined.filter((r) => r.status === 'Cancelled').length,
    };
  }, [received, sent]);

  const filteredList = useMemo(() => {
    if (activeTab === 'incoming' && !isLearnerOnly) {
      return received
        .filter((r) => r.status === 'Pending')
        .map((r) => ({ ...r, direction: 'incoming' }));
    }
    if (activeTab === 'sent') {
      return sent
        .filter((r) => r.status === 'Pending')
        .map((r) => ({ ...r, direction: 'sent' }));
    }
    const combined = [
      ...received.map((r) => ({ ...r, direction: 'incoming' })),
      ...sent.map((r) => ({ ...r, direction: 'sent' })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return combined.filter((r) => r.status === activeTab);
  }, [activeTab, isLearnerOnly, received, sent]);

  const isLoading = (!isLearnerOnly && recLoading) || sentLoading;
  const isError = (!isLearnerOnly && recError) || sentError;

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        livePulse={isLearnerOnly ? counts.sent > 0 : counts.incoming > 0}
        image="/images/hero-mentorship.jpg"
        imageAlt="Practitioner and learner connecting"
        eyebrow={isLearnerOnly ? 'Mentorship Requests' : 'Mentorship Inbox'}
        title="Mentorship Requests"
        subtitle={
          isLearnerOnly
            ? 'Send requests to mentors and view their acceptance response to join as a mentee.'
            : 'Review incoming mentee requests, accept mentees with a response note, and track request statuses.'
        }
        rightContent={
          isLearnerOnly ? (
            <div className="flex items-center gap-3">
              <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-2.5 text-center backdrop-blur-md">
                <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                  {counts.sent}
                </p>
                <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
                  Awaiting Reply
                </p>
              </div>
              <Link to="/mentors">
                <Button variant="hero" size="sm">
                  Find Mentors
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-2.5 text-center backdrop-blur-md">
              <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                {counts.incoming}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
                Pending Review
              </p>
            </div>
          )
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3 dark:border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#4338CA] text-white'
                : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                activeTab === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-[#F8F9FC] text-[#172033] dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {counts[tab.id] ?? 0}
            </span>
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
          illustration="default"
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
                          className="text-base font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                        >
                          {otherUser?.fullName}
                        </Link>
                        <Badge variant="neutral">{isIncoming ? 'Incoming' : 'Sent'}</Badge>
                        {req.requestType === 'skill_exchange' && (
                          <Badge variant="emerald">Skill Exchange</Badge>
                        )}
                        <Badge variant="indigo">{req.skillName}</Badge>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            STATUS_COLORS[req.status]
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {otherUser?.headline || otherUser?.professionOrEducation} • Requested{' '}
                        {formatDate(req.createdAt)}
                      </p>

                      <div className="mt-2 space-y-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3 text-sm dark:border-slate-800 dark:bg-slate-800/60">
                        {req.requestType === 'skill_exchange' && req.offeredSkillName && (
                          <p className="text-xs font-semibold text-[#15803D] dark:text-emerald-400">
                            Offering in exchange: {req.offeredSkillName}
                          </p>
                        )}
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                          Learning Objective
                        </p>
                        <p className="text-[#172033] dark:text-slate-200">
                          {req.learningObjective}
                        </p>
                        <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                          Message
                        </p>
                        <p className="text-[#64748B] dark:text-slate-300">{req.message}</p>
                        {req.preferredSchedule && (
                          <p className="pt-1 text-xs text-[#64748B]">
                            Preferred schedule: {req.preferredSchedule}
                          </p>
                        )}
                      </div>

                      {req.status === 'Accepted' && (
                        <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                          <p className="font-semibold">
                            {isIncoming
                              ? 'Accepted as your mentee'
                              : `${otherUser?.fullName || 'Mentor'} accepted you as a mentee`}
                          </p>
                          {req.responseMessage && (
                            <p className="mt-0.5 text-emerald-800 dark:text-emerald-300">
                              {req.responseMessage}
                            </p>
                          )}
                        </div>
                      )}

                      {req.status === 'Rejected' && req.responseMessage && (
                        <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                          <p className="font-semibold">Mentor Response</p>
                          <p className="mt-0.5">{req.responseMessage}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to={`/profile/${otherUser?._id}`}>
                      <Button variant="outline" size="sm">
                        View Profile
                      </Button>
                    </Link>

                    {req.status === 'Accepted' && (
                      <Link to={req.mentorshipId ? `/mentorships/${req.mentorshipId}` : '/mentorships'}>
                        <Button size="sm">
                          <MessageSquare className="h-4 w-4" />
                          Open Workspace
                        </Button>
                      </Link>
                    )}

                    {isIncoming && req.status === 'Pending' && !isLearnerOnly && (
                      <>
                        <Button
                          size="sm"
                          loading={acceptMutation.isPending}
                          onClick={() => {
                            setAcceptTarget(req);
                            setAcceptNote(
                              `Happy to accept you as my mentee for ${req.skillName}! Let's connect in our workspace.`
                            );
                          }}
                        >
                          <Check className="h-4 w-4" />
                          Accept as Mentee
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setRejectNote('');
                            setConfirmState({ type: 'reject', request: req });
                          }}
                        >
                          <X className="h-4 w-4" />
                          Decline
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

      <Modal
        isOpen={Boolean(acceptTarget)}
        onClose={() => setAcceptTarget(null)}
        title={`Accept ${acceptTarget?.sender?.fullName || 'Learner'} as Mentee`}
        subtitle="Send an acceptance message so the mentee knows they are accepted and can start interacting in your mentorship workspace."
      >
        <div className="space-y-4">
          <Textarea
            label="Response Message to Mentee"
            rows={3}
            value={acceptNote}
            onChange={(e) => setAcceptNote(e.target.value)}
            placeholder="Welcome! Happy to accept you as my mentee..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAcceptTarget(null)}>
              Cancel
            </Button>
            <Button
              loading={acceptMutation.isPending}
              onClick={() =>
                acceptMutation.mutate({
                  id: acceptTarget._id,
                  responseMessage: acceptNote.trim(),
                })
              }
            >
              <Check className="h-4 w-4" />
              Accept as Mentee &amp; Respond
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={() => {
          if (confirmState.type === 'reject') {
            rejectMutation.mutate({
              id: confirmState.request._id,
              responseMessage: rejectNote.trim(),
            });
          } else {
            cancelMutation.mutate(confirmState.request._id);
          }
        }}
        loading={rejectMutation.isPending || cancelMutation.isPending}
        title={
          confirmState?.type === 'reject'
            ? 'Decline mentorship request?'
            : 'Cancel mentorship request?'
        }
        description={
          confirmState?.type === 'reject'
            ? `Decline ${confirmState?.request?.sender?.fullName}'s request for ${confirmState?.request?.skillName}?`
            : `Withdraw your request to ${confirmState?.request?.receiver?.fullName} for ${confirmState?.request?.skillName}?`
        }
        confirmLabel={confirmState?.type === 'reject' ? 'Decline' : 'Cancel Request'}
      />
    </div>
  );
};
