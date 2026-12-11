import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Plus,
  Send,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { communityService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate, formatDateTime, STATUS_COLORS } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const sessionSchema = z.object({
  title: z.string().trim().min(3, 'Session title is required').max(140),
  scheduledDate: z.string().min(1, 'Date and time required'),
  durationMinutes: z.coerce.number().min(15).max(240).default(60),
  meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).default('Online Video'),
  meetingLink: z.string().max(500).optional().default(''),
  agenda: z.string().max(1000).optional().default(''),
});

const postSchema = z.object({
  title: z.string().max(140).optional().default(''),
  postType: z.enum(['discussion', 'announcement', 'notes', 'video']).default('discussion'),
  content: z.string().trim().min(2, 'Please write a message').max(2000),
  resourceUrl: z.string().max(500).optional().default(''),
});

export const CommunityDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [sessionModalOpen, setSessionModalOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['community', id],
    queryFn: () => communityService.getById(id),
    refetchInterval: 20000,
  });

  const sessionForm = useForm({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      title: '',
      scheduledDate: '',
      durationMinutes: 60,
      meetingMode: 'Online Video',
      meetingLink: '',
      agenda: '',
    },
  });

  const postForm = useForm({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: '',
      postType: 'discussion',
      content: '',
      resourceUrl: '',
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['community', id] });
    queryClient.invalidateQueries({ queryKey: ['communities'] });
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
  };

  const joinMutation = useMutation({
    mutationFn: () => communityService.join(id),
    onSuccess: (res) => {
      invalidate();
      toast.success(res.message || 'Joined community!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const leaveMutation = useMutation({
    mutationFn: () => communityService.leave(id),
    onSuccess: (res) => {
      invalidate();
      toast.info(res.message || 'Left community.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createSessionMutation = useMutation({
    mutationFn: (vals) => communityService.createSession(id, vals),
    onSuccess: (res) => {
      invalidate();
      toast.success(res.message || 'Subject session scheduled!');
      setSessionModalOpen(false);
      sessionForm.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const joinSessionMutation = useMutation({
    mutationFn: (sessionId) => communityService.joinSession(id, sessionId),
    onSuccess: (res) => {
      invalidate();
      toast.success(res.message || 'Registered for subject session!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const sessionStatusMutation = useMutation({
    mutationFn: ({ sessionId, status }) =>
      communityService.updateSessionStatus(id, sessionId, status),
    onSuccess: (res) => {
      invalidate();
      toast.success(res.message || 'Session updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createPostMutation = useMutation({
    mutationFn: (vals) => communityService.createPost(id, vals),
    onSuccess: () => {
      invalidate();
      postForm.reset({ title: '', postType: 'discussion', content: '', resourceUrl: '' });
      toast.success('Posted to community!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (isLoading) return <CardSkeleton count={3} />;
  if (isError || !data?.community) {
    return <ErrorState description={getErrorMessage(error)} onRetry={refetch} />;
  }

  const community = data.community;
  const sessions = community.sessions || [];
  const posts = community.posts || [];
  const members = community.members || [];
  const isCreator = Boolean(community.isCreator);
  const isMember = Boolean(community.isMember);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/communities'))}
        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#4338CA] dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      {/* Community Hero Header */}
      <Card className="overflow-hidden">
        <div className="relative h-28 w-full overflow-hidden bg-[#13256B]">
          <img
            src="/images/mentors-community.jpg"
            alt="Subject community banner"
            className="animate-hero-zoom h-full w-full object-cover object-center opacity-40"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0F1B4C]/92 via-[#1C3593]/75 to-[#3730A3]/50"
            aria-hidden="true"
          />
        </div>

        <div className="p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="indigo">
                  <BookOpen className="h-3 w-3" />
                  Subject: {community.subject}
                </Badge>
                {community.category?.name && (
                  <Badge variant="neutral">{community.category.name}</Badge>
                )}
                {isCreator && <Badge variant="emerald">Mentor Lead</Badge>}
              </div>

              <h1 className="mt-2 font-display text-2xl font-bold text-[#172033] dark:text-white">
                {community.name}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-[#64748B] dark:text-slate-300">
                {community.description ||
                  `Subject community for ${community.subject} sessions, Q&A, and mentor-shared study notes.`}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#64748B] dark:text-slate-400">
                <Link
                  to={`/profile/${community.creator?._id}`}
                  className="inline-flex items-center gap-2 font-semibold text-[#4338CA] hover:underline dark:text-indigo-300"
                >
                  <Avatar
                    src={community.creator?.profileImage}
                    name={community.creator?.fullName}
                    size="xs"
                  />
                  Led by {community.creator?.fullName}
                </Link>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="h-3.5 w-3.5" />
                  {community.memberCount} member{community.memberCount === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="h-3.5 w-3.5" />
                  {sessions.length} subject session{sessions.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {isCreator ? (
                <Button size="sm" onClick={() => setSessionModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Schedule {community.subject} Session
                </Button>
              ) : isMember ? (
                <Button
                  size="sm"
                  variant="outline"
                  loading={leaveMutation.isPending}
                  onClick={() => leaveMutation.mutate()}
                >
                  <UserMinus className="h-4 w-4" />
                  Leave Community
                </Button>
              ) : (
                <Button
                  size="sm"
                  loading={joinMutation.isPending}
                  onClick={() => joinMutation.mutate()}
                >
                  <UserPlus className="h-4 w-4" />
                  Join Community
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Subject Sessions + Community Thread */}
        <div className="space-y-6 lg:col-span-8">
          {/* Subject Sessions */}
          <Card className="p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#172033] dark:text-white">
                  <Calendar className="h-4.5 w-4.5 text-[#4338CA]" />
                  {community.subject} Sessions ({sessions.length})
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Live group sessions dedicated to {community.subject}.
                </p>
              </div>
              {isCreator && (
                <Button size="sm" variant="outline" onClick={() => setSessionModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Subject Session
                </Button>
              )}
            </div>

            {sessions.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title={`No ${community.subject} sessions scheduled yet`}
                description={
                  isCreator
                    ? `Schedule your first ${community.subject} live session for members of this community.`
                    : `Sessions scheduled by ${community.creator?.fullName} for ${community.subject} will appear here.`
                }
                action={
                  isCreator ? (
                    <Button size="sm" onClick={() => setSessionModalOpen(true)}>
                      <Plus className="h-4 w-4" />
                      Schedule {community.subject} Session
                    </Button>
                  ) : null
                }
              />
            ) : (
              <div className="space-y-3">
                {sessions.map((s) => {
                  const isEditable = ['Scheduled', 'Rescheduled'].includes(s.status);
                  return (
                    <div
                      key={s._id}
                      className="rounded-xl border border-[#E5E7EB] p-4 dark:border-slate-800"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#172033] dark:text-white">
                              {s.title}
                            </p>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                STATUS_COLORS[s.status]
                              }`}
                            >
                              {s.status}
                            </span>
                            <Badge variant="emerald">Free Community Session</Badge>
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDateTime(s.scheduledDate)} ({s.durationMinutes} min)
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Video className="h-3 w-3" />
                              {s.meetingMode}
                            </span>
                            <span>•</span>
                            <span>{s.attendeeCount ?? 0} attending</span>
                          </p>
                          {s.agenda && (
                            <p className="mt-2 text-xs text-[#475569] dark:text-slate-300">
                              {s.agenda}
                            </p>
                          )}
                          {s.meetingLink && isEditable && (
                            <a
                              href={s.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline"
                            >
                              Join Live Session
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                          {isCreator && isEditable && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                loading={sessionStatusMutation.isPending}
                                onClick={() =>
                                  sessionStatusMutation.mutate({
                                    sessionId: s._id,
                                    status: 'Completed',
                                  })
                                }
                              >
                                <Check className="h-3.5 w-3.5" />
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-rose-600"
                                loading={sessionStatusMutation.isPending}
                                onClick={() =>
                                  sessionStatusMutation.mutate({
                                    sessionId: s._id,
                                    status: 'Cancelled',
                                  })
                                }
                              >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                              </Button>
                            </>
                          )}
                          {!isCreator && isMember && isEditable && (
                            s.isAttending ? (
                              <Badge variant="emerald">
                                <CheckCircle2 className="h-3 w-3" />
                                Registered
                              </Badge>
                            ) : (
                              <Button
                                size="sm"
                                loading={joinSessionMutation.isPending}
                                onClick={() => joinSessionMutation.mutate(s._id)}
                              >
                                Join / RSVP
                              </Button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Subject Discussions, Notes & Videos */}
          <Card className="p-6">
            <h2 className="mb-1 flex items-center gap-2 font-display text-base font-bold text-[#172033] dark:text-white">
              <MessageSquare className="h-4.5 w-4.5 text-[#4338CA]" />
              {community.subject} Discussions, Notes &amp; Videos ({posts.length})
            </h2>
            <p className="mb-4 text-xs text-[#64748B] dark:text-slate-400">
              Ask questions, share {community.subject} notes or video links, and interact with peers.
            </p>

            {isMember ? (
              <form
                onSubmit={postForm.handleSubmit((vals) => createPostMutation.mutate(vals))}
                className="mb-6 space-y-3 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC] p-4 dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Input
                      placeholder="Topic / Title (optional)"
                      {...postForm.register('title')}
                    />
                  </div>
                  <Select {...postForm.register('postType')}>
                    <option value="discussion">Discussion / Question</option>
                    <option value="notes">Subject Notes</option>
                    <option value="video">Video / Recording Link</option>
                    {isCreator && <option value="announcement">Mentor Announcement</option>}
                  </Select>
                </div>
                <Textarea
                  rows={3}
                  required
                  placeholder={`Share a question, ${community.subject} summary, or resource...`}
                  error={postForm.formState.errors.content?.message}
                  {...postForm.register('content')}
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    <Input
                      placeholder="Optional resource/video URL (https://...)"
                      {...postForm.register('resourceUrl')}
                    />
                  </div>
                  <Button type="submit" loading={createPostMutation.isPending}>
                    <Send className="h-4 w-4" />
                    Post
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mb-6 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-4 text-center text-xs text-[#4338CA] dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
                Join this subject community to participate in discussions and RSVP to sessions.
              </div>
            )}

            {posts.length === 0 ? (
              <p className="py-4 text-center text-sm text-[#64748B]">
                No posts yet. Start the conversation on {community.subject}!
              </p>
            ) : (
              <div className="space-y-3">
                {posts.map((post) => (
                  <div
                    key={post._id}
                    className="rounded-xl border border-[#E5E7EB] p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={post.author?.profileImage}
                          name={post.author?.fullName}
                          size="sm"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              to={`/profile/${post.author?._id}`}
                              className="text-xs font-semibold text-[#172033] hover:text-[#4338CA] dark:text-white"
                            >
                              {post.author?.fullName}
                            </Link>
                            {String(post.author?._id) === String(community.creator?._id) && (
                              <Badge variant="indigo" className="px-1.5 py-0 text-[10px]">
                                Mentor
                              </Badge>
                            )}
                            <Badge variant="neutral" className="px-1.5 py-0 text-[10px] capitalize">
                              {post.postType}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-[#64748B] tabular-nums">
                            {formatDate(post.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                    {post.title && (
                      <h3 className="mt-2.5 text-sm font-bold text-[#172033] dark:text-white">
                        {post.title}
                      </h3>
                    )}
                    <p className="mt-1.5 whitespace-pre-line text-sm text-[#475569] dark:text-slate-300">
                      {post.content}
                    </p>
                    {post.resourceUrl && (
                      <a
                        href={post.resourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline"
                      >
                        Open Attached Material
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Members Sidebar */}
        <div className="lg:col-span-4">
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-[#172033] dark:text-white">
              <UserCheck className="h-4 w-4 text-[#4338CA]" />
              Community Members ({members.length})
            </h2>
            <div className="space-y-2.5">
              {members.map((m) => (
                <Link
                  key={m._id}
                  to={`/profile/${m._id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] p-2.5 transition-colors hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar src={m.profileImage} name={m.fullName} size="xs" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#172033] dark:text-white">
                        {m.fullName}
                        {String(m._id) === String(user?._id) ? ' (You)' : ''}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">
                        {m.headline || m.mode}
                      </p>
                    </div>
                  </div>
                  {String(m._id) === String(community.creator?._id) && (
                    <Badge variant="indigo" className="shrink-0 text-[10px]">
                      Mentor
                    </Badge>
                  )}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Schedule Subject Session Modal (Creator Mentor) */}
      <Modal
        isOpen={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title={`Schedule ${community.subject} Session`}
        subtitle={`Create a free group session inside "${community.name}" for your subject community members.`}
      >
        <form
          onSubmit={sessionForm.handleSubmit((vals) => createSessionMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Session Title"
            required
            placeholder={`e.g. ${community.subject} Live Workshop & Q&A`}
            error={sessionForm.formState.errors.title?.message}
            {...sessionForm.register('title')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Date & Time"
              type="datetime-local"
              required
              error={sessionForm.formState.errors.scheduledDate?.message}
              {...sessionForm.register('scheduledDate')}
            />
            <Select label="Duration" {...sessionForm.register('durationMinutes')}>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
              <option value="90">90 minutes</option>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Meeting Mode" {...sessionForm.register('meetingMode')}>
              <option value="Online Video">Online Video</option>
              <option value="In-Person">In-Person</option>
              <option value="Async / Chat">Async / Chat</option>
            </Select>
            <Input
              label="Meeting Link (auto-generated if blank)"
              placeholder="https://meet.jit.si/..."
              {...sessionForm.register('meetingLink')}
            />
          </div>

          <Textarea
            label="Agenda / Topics Covered"
            rows={3}
            placeholder={`Outline the ${community.subject} topics you'll cover in this session...`}
            {...sessionForm.register('agenda')}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSessionModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createSessionMutation.isPending}>
              Schedule Subject Session
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
