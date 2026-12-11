import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Coins,
  ExternalLink,
  FileText,
  FolderOpen,
  Lock,
  Plus,
  Search,
  Trash2,
  Video,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  engagementService,
  mentorshipService,
  rewardsService,
  skillService,
} from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';
import { SkillDomainIcon } from '../../components/brand/SkillVisuals';

const resourceSchema = z.object({
  title: z.string().min(3, 'Title is required').max(150),
  relatedSkill: z.string().min(2, 'Related skill is required').max(100),
  resourceType: z.enum(['link', 'document', 'article', 'video', 'course', 'notes', 'recording']),
  url: z.string().optional(),
  mentorshipId: z.string().optional(),
  categoryId: z.string().optional(),
  description: z.string().max(800).optional(),
  notesContent: z.string().max(5000).optional(),
  isMissedSessionCatchup: z.boolean().optional(),
  isPremium: z.boolean().optional(),
  creditCost: z.coerce.number().min(0).max(200).optional(),
});

export const ResourcesPage = () => {
  const { user, wallet, isAuthenticated, isAdmin, refreshAuth } = useAuth();
  const isMentorCapable = ['mentor', 'both'].includes(user?.mode) || isAdmin;
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'missed' | 'video' | 'notes'
  const [modalOpen, setModalOpen] = useState(false);
  const [unlockTarget, setUnlockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [file, setFile] = useState(null);
  const debouncedSearch = useDebounce(search, 250);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['resources', debouncedSearch, filterMode],
    queryFn: () =>
      engagementService.getResources({
        search: debouncedSearch,
        ...(filterMode === 'missed' ? { missedOnly: 'true' } : {}),
        ...(filterMode === 'video' ? { resourceType: 'video,recording' } : {}),
        ...(filterMode === 'notes' ? { resourceType: 'notes,document' } : {}),
      }),
  });

  const { data: mentorshipsData } = useQuery({
    queryKey: ['mentorships'],
    queryFn: () => mentorshipService.getAll(),
    enabled: isAuthenticated,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
  });

  const form = useForm({
    resolver: zodResolver(resourceSchema),
    defaultValues: {
      title: '',
      relatedSkill: '',
      resourceType: 'article',
      url: '',
      mentorshipId: '',
      categoryId: '',
      description: '',
      notesContent: '',
      isMissedSessionCatchup: false,
      isPremium: false,
      creditCost: 15,
    },
  });

  const isPremiumChecked = form.watch('isPremium');

  const createMutation = useMutation({
    mutationFn: (vals) => {
      const formData = new FormData();
      Object.entries(vals).forEach(([k, v]) => {
        if (v !== undefined && v !== '') formData.append(k, String(v));
      });
      if (file) formData.append('file', file);
      return engagementService.createResource(formData);
    },
    onSuccess: async (res) => {
      await refreshAuth();
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['my-achievements'] });
      toast.success(res.message || 'Resource shared!');
      setModalOpen(false);
      setFile(null);
      form.reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const unlockMutation = useMutation({
    mutationFn: (id) => rewardsService.unlockResource(id),
    onSuccess: async (res) => {
      await refreshAuth();
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
      toast.success(res.message || 'Premium resource unlocked!');
      setUnlockTarget(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
      setUnlockTarget(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => engagementService.deleteResource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      setDeleteTarget(null);
      toast.info('Resource removed.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const resources = data?.resources || [];

  return (
    <div className={isAuthenticated ? 'space-y-6' : 'mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6'}>
      <PageHeroBanner
        image="/images/resources-library.jpg"
        imageAlt="Curated books, notebooks, and laptop on sunlit library oak table"
        eyebrow="Community & Session Library"
        title="Learning Resources, Notes & Recordings"
        subtitle="Access mentor session notes, missed-session video catch-ups, study playbooks, and curated links."
        rightContent={
          isAuthenticated ? (
            <Button
              variant="hero"
              onClick={() => setModalOpen(true)}
              className="shadow-md"
            >
              <Plus className="h-4 w-4" />
              {isMentorCapable ? 'Upload Notes / Video (+5 cr)' : 'Share Resource (+5 cr)'}
            </Button>
          ) : null
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search learning resources"
              placeholder="Search by title, notes, description, or skill..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-sm text-[#172033] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'missed', label: 'Missed Session Catch-ups' },
              { id: 'video', label: 'Videos' },
              { id: 'notes', label: 'Session Notes' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filterMode === f.id
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {isLoading ? (
        <CardSkeleton count={4} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          illustration="default"
          title="No resources found"
          description="Share a helpful article, guide, or document with the community."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {resources.map((res, idx) => {
            const canDelete = isAdmin || res.uploadedBy?._id === user?._id;
            const locked = res.isPremium && !res.isUnlocked;

            return (
              <RevealOnScroll key={res._id} delay={Math.min(idx * 50, 200)}>
                <Card hover className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <SkillDomainIcon skillName={res.relatedSkill} size="sm" />
                      <Badge variant="indigo">{res.relatedSkill}</Badge>
                      <Badge variant="neutral" className="capitalize">
                        {res.resourceType}
                      </Badge>
                      {res.isMissedSessionCatchup && (
                        <Badge variant="amber">Missed Session Catch-up</Badge>
                      )}
                      {res.isPremium && (
                        <Badge variant="amber" className="tabular-nums">
                          {locked ? (
                            <>
                              <Lock className="h-3 w-3" />
                              Premium ({res.creditCost} cr)
                            </>
                          ) : (
                            'Premium Unlocked'
                          )}
                        </Badge>
                      )}
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(res)}
                        className="rounded-lg p-1 text-[#64748B] hover:text-rose-600 cursor-pointer"
                        aria-label="Delete resource"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <h2 className="mt-3 text-base font-semibold text-[#172033] dark:text-white">
                    {res.title}
                  </h2>
                  {res.session && (
                    <p className="mt-1 text-[11px] font-medium text-[#4338CA] dark:text-indigo-300">
                      Session: {res.session.title} ({formatDate(res.session.scheduledDate)})
                    </p>
                  )}
                  {res.description && (
                    <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-300">
                      {res.description}
                    </p>
                  )}
                  {!locked && res.notesContent && (
                    <div className="mt-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3 text-xs whitespace-pre-line text-[#172033] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                      {res.notesContent}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Avatar
                      src={res.uploadedBy?.profileImage}
                      name={res.uploadedBy?.fullName}
                      size="xs"
                    />
                    <span className="text-xs text-[#64748B] tabular-nums">
                      {res.uploadedBy?.fullName} • {formatDate(res.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {locked ? (
                      isAuthenticated ? (
                        <Button size="sm" onClick={() => setUnlockTarget(res)}>
                          <Coins className="h-3.5 w-3.5" />
                          Unlock ({res.creditCost} cr)
                        </Button>
                      ) : (
                        <Badge variant="neutral">Log in to unlock</Badge>
                      )
                    ) : (
                      <>
                        {res.fileUrl && (
                          <a
                            href={res.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {res.fileName || 'Document'}
                          </a>
                        )}
                        {res.url && (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline"
                          >
                            {['video', 'recording'].includes(res.resourceType) ? (
                              <Video className="h-3.5 w-3.5" />
                            ) : (
                              <ExternalLink className="h-3.5 w-3.5" />
                            )}
                            {['video', 'recording'].includes(res.resourceType)
                              ? 'Watch Video'
                              : 'Visit Link'}
                          </a>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </Card>
              </RevealOnScroll>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Share Learning Notes, Video or Resource (+5 Credits)"
        subtitle="Provide written session notes, a video/resource URL, or upload a file (PDF/DOCX/MP4 up to 25MB)."
      >
        <form
          onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4"
        >
          <Input
            label="Resource Title"
            required
            placeholder="e.g. Week 2 React Hooks Catch-up Notes & Recording"
            error={form.formState.errors.title?.message}
            {...form.register('title')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Related Skill"
              required
              placeholder="e.g. React"
              error={form.formState.errors.relatedSkill?.message}
              {...form.register('relatedSkill')}
            />
            <Select label="Type" {...form.register('resourceType')}>
              <option value="notes">Session Notes</option>
              <option value="recording">Missed Session Recording</option>
              <option value="video">Video</option>
              <option value="document">Document / Slides</option>
              <option value="article">Article</option>
              <option value="link">Link / Tool</option>
              <option value="course">Course</option>
            </Select>
          </div>

          <Input
            label="Video / Resource URL (optional)"
            placeholder="https://youtube.com/... or https://..."
            {...form.register('url')}
          />

          <Textarea
            label="Written Session Notes / Summary (optional)"
            rows={3}
            placeholder="Paste key points, code snippets, or missed-session takeaways..."
            {...form.register('notesContent')}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#172033] dark:text-slate-300">
              Upload Document or Video Clip (optional)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.mp4,.webm,.mov"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#EEF2FF] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#4338CA] hover:file:bg-[#E0E7FF]"
            />
          </div>

          {isMentorCapable && (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-[#4338CA]"
                {...form.register('isMissedSessionCatchup')}
              />
              Tag as Missed Session Catch-up (notes / recording for mentee)
            </label>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Category (optional)" {...form.register('categoryId')}>
              <option value="">None</option>
              {(categoriesData?.categories || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select label="Attach to Mentorship (optional)" {...form.register('mentorshipId')}>
              <option value="">Community-wide</option>
              {(mentorshipsData?.mentorships || []).map((m) => (
                <option key={m._id} value={m._id}>
                  {m.skillName} ({m.status})
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E5E7EB] p-3 dark:border-slate-700">
            <label className="flex items-center gap-2 text-sm font-medium text-[#172033] dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-[#4338CA]"
                {...form.register('isPremium')}
              />
              Mark as Premium Playbook (credit-gated)
            </label>
            {isPremiumChecked && (
              <div className="w-36">
                <Input
                  label="Credit Cost"
                  type="number"
                  min="5"
                  max="200"
                  {...form.register('creditCost')}
                />
              </div>
            )}
          </div>

          <Textarea label="Description" rows={3} {...form.register('description')} />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Share &amp; Earn +5 Credits
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        onConfirm={() => unlockMutation.mutate(unlockTarget._id)}
        loading={unlockMutation.isPending}
        variant="primary"
        title={`Unlock "${unlockTarget?.title}"?`}
        description={`Cost: ${unlockTarget?.creditCost} credits • Available balance: ${
          wallet?.balance ?? 0
        } cr • Remaining after unlock: ${
          (wallet?.balance ?? 0) - (unlockTarget?.creditCost ?? 0)
        } cr.`}
        confirmLabel={`Unlock for ${unlockTarget?.creditCost || 0} Credits`}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        loading={deleteMutation.isPending}
        title="Remove learning resource?"
        description={`Delete "${deleteTarget?.title}" from community resources?`}
        confirmLabel="Remove Resource"
      />
    </div>
  );
};
