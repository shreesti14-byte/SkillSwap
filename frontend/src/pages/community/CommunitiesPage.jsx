import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { communityService, skillService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const createCommunitySchema = z.object({
  name: z.string().trim().min(3, 'Community name must be at least 3 characters').max(120),
  subject: z.string().trim().min(2, 'Subject is required').max(100),
  categoryId: z.string().optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
});

export const CommunitiesPage = () => {
  const { user, skills = [] } = useAuth();
  const isMentorCapable = ['mentor', 'both'].includes(user?.mode) || user?.role === 'admin';
  const toast = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('all'); // 'all' | 'mine'
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 250);
  const teachSkills = useMemo(() => skills.filter((s) => s.type === 'teach'), [skills]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['communities', tab, debouncedSearch, selectedSubject],
    queryFn: () =>
      communityService.getAll({
        ...(tab === 'mine' ? { mine: 'true' } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(selectedSubject ? { subject: selectedSubject } : {}),
      }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
    staleTime: 60000,
  });

  const communities = useMemo(() => data?.communities || [], [data]);
  const subjects = useMemo(() => {
    const uniq = Array.from(new Set(communities.map((c) => c.subject).filter(Boolean)));
    return uniq;
  }, [communities]);

  const form = useForm({
    resolver: zodResolver(createCommunitySchema),
    defaultValues: {
      name: '',
      subject: teachSkills[0]?.name || '',
      categoryId: '',
      description: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (vals) => communityService.create(vals),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['communities'] });
      toast.success(res.message || 'Subject community created!');
      setCreateOpen(false);
      form.reset({
        name: '',
        subject: teachSkills[0]?.name || '',
        categoryId: '',
        description: '',
      });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const joinMutation = useMutation({
    mutationFn: (id) => communityService.join(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['communities'] });
      toast.success(res.message || 'Joined community!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        livePulse
        image="/images/mentors-community.jpg"
        imageAlt="Mentors and learners collaborating in subject communities"
        eyebrow="Subject Cohorts & Group Sessions"
        title="Subject Communities"
        subtitle={
          isMentorCapable
            ? 'Create separate communities for each subject you teach, host subject-specific live sessions, and share notes with learners.'
            : 'Join subject-based communities led by mentors to attend subject sessions, ask questions, and review study notes.'
        }
        rightContent={
          isMentorCapable ? (
            <Button
              variant="hero"
              onClick={() => {
                form.reset({
                  name: '',
                  subject: teachSkills[0]?.name || '',
                  categoryId: '',
                  description: '',
                });
                setCreateOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create Subject Community
            </Button>
          ) : null
        }
      />

      {/* Tabs & Search */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Subject Communities' },
              { id: 'mine', label: isMentorCapable ? 'My Created & Joined' : 'Joined Communities' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search community or subject..."
              aria-label="Search communities"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-xs text-[#172033] focus:border-[#4338CA] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
            <span className="text-[11px] font-medium text-[#64748B]">Subjects:</span>
            <button
              type="button"
              onClick={() => setSelectedSubject('')}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium ${
                selectedSubject === ''
                  ? 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'bg-[#F8F9FC] text-[#64748B] dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              All
            </button>
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  selectedSubject === subj
                    ? 'bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'bg-[#F8F9FC] text-[#64748B] dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        )}
      </Card>

      {isLoading ? (
        <CardSkeleton count={4} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : communities.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No subject communities yet"
          description={
            isMentorCapable
              ? 'Create separate communities for different subjects you teach and schedule subject-specific sessions inside each one.'
              : 'No subject communities match your filter yet. Check back soon or explore mentors directly.'
          }
          action={
            isMentorCapable ? (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create First Subject Community
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {communities.map((comm, idx) => (
            <RevealOnScroll key={comm._id} delay={Math.min(idx * 50, 200)}>
              <Card hover className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="indigo">
                      <BookOpen className="h-3 w-3" />
                      {comm.subject}
                    </Badge>
                    {comm.isCreator ? (
                      <Badge variant="emerald">Your Community</Badge>
                    ) : comm.isMember ? (
                      <Badge variant="neutral">
                        <UserCheck className="h-3 w-3" />
                        Joined
                      </Badge>
                    ) : null}
                  </div>

                  <h2 className="mt-3 font-display text-base font-bold text-[#172033] dark:text-white">
                    {comm.name}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                    {comm.description ||
                      `Dedicated mentor-led community for ${comm.subject} sessions, Q&A, and study resources.`}
                  </p>

                  <div className="mt-4 flex items-center gap-2.5">
                    <Avatar
                      src={comm.creator?.profileImage}
                      name={comm.creator?.fullName}
                      size="xs"
                    />
                    <div className="min-w-0 text-xs">
                      <p className="truncate font-semibold text-[#172033] dark:text-slate-200">
                        {comm.creator?.fullName}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">Mentor Lead</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
                  <div className="mb-3 flex items-center justify-between text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#4338CA]" />
                      {comm.memberCount} member{comm.memberCount === 1 ? '' : 's'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                      {comm.upcomingSessionCount} session{comm.upcomingSessionCount === 1 ? '' : 's'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5 text-[#64748B]" />
                      {comm.postCount}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    {!comm.isMember && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        loading={joinMutation.isPending}
                        onClick={() => joinMutation.mutate(comm._id)}
                      >
                        Join
                      </Button>
                    )}
                    <Link to={`/communities/${comm._id}`} className="flex-1">
                      <Button size="sm" className="w-full">
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            </RevealOnScroll>
          ))}
        </div>
      )}

      {/* Create Subject Community Modal (Mentors) */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Subject Community"
        subtitle="Create a dedicated community space for any subject so you can host subject sessions and engage with learners."
      >
        <form
          onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Community Name"
            required
            placeholder="e.g. React & Frontend Mastery Group"
            error={form.formState.errors.name?.message}
            {...form.register('name')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Input
                label="Subject"
                required
                placeholder="e.g. React, Python, System Design"
                error={form.formState.errors.subject?.message}
                {...form.register('subject')}
              />
              {teachSkills.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {teachSkills.slice(0, 4).map((s) => (
                    <button
                      key={s._id}
                      type="button"
                      onClick={() => form.setValue('subject', s.name)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-medium text-[#4338CA] hover:bg-[#E0E7FF]"
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Select label="Category (optional)" {...form.register('categoryId')}>
              <option value="">Select category</option>
              {(categoriesData?.categories || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <Textarea
            label="Description"
            rows={3}
            placeholder="Describe what topics, live sessions, and study guidance members will get in this subject community..."
            {...form.register('description')}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Subject Community
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
