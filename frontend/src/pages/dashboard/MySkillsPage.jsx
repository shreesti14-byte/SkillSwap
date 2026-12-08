import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BookOpen, Edit3, Layers, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { skillService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { EXPERIENCE_LEVELS } from '../../utils/constants';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { EmptyState } from '../../components/common/States';
import { SkillDomainIcon } from '../../components/brand/SkillVisuals';

const skillFormSchema = z.object({
  name: z.string().min(2, 'Skill name must be at least 2 characters').max(100),
  type: z.enum(['teach', 'learn']),
  category: z.string().min(1, 'Select a category'),
  proficiencyLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
  yearsOfExperience: z.coerce.number().min(0).max(50),
  description: z.string().max(500).optional(),
});

export const MySkillsPage = () => {
  const { user, skills, refreshAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const mode = user?.mode || 'learner';
  const canTeach = mode === 'mentor' || mode === 'both';
  const canLearn = mode === 'learner' || mode === 'both';
  const defaultSkillType = canTeach && !canLearn ? 'teach' : 'learn';

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
  });
  const categories = categoriesData?.categories || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(skillFormSchema),
    defaultValues: {
      name: '',
      type: defaultSkillType,
      category: '',
      proficiencyLevel: 'intermediate',
      yearsOfExperience: 1,
      description: '',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values) =>
      editingSkill
        ? skillService.updateSkill(editingSkill._id, values)
        : skillService.createSkill(values),
    onSuccess: async () => {
      await refreshAuth();
      queryClient.invalidateQueries({ queryKey: ['skills-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['recommended-mentors'] });
      toast.success(editingSkill ? 'Skill updated!' : 'Skill added!');
      setModalOpen(false);
      setEditingSkill(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => skillService.deleteSkill(id),
    onSuccess: async () => {
      await refreshAuth();
      queryClient.invalidateQueries({ queryKey: ['skills-catalog'] });
      toast.success('Skill deleted.');
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openAddModal = (requestedType) => {
    const type = requestedType || defaultSkillType;
    setEditingSkill(null);
    reset({
      name: '',
      type,
      category: categories[0]?._id || '',
      proficiencyLevel: type === 'teach' ? 'advanced' : 'beginner',
      yearsOfExperience: type === 'teach' ? 2 : 0,
      description: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (skill) => {
    setEditingSkill(skill);
    reset({
      name: skill.name,
      type: skill.type,
      category: skill.category?._id || skill.category,
      proficiencyLevel: skill.proficiencyLevel,
      yearsOfExperience: skill.yearsOfExperience || 0,
      description: skill.description || '',
    });
    setModalOpen(true);
  };

  const teachSkills = skills.filter((s) => s.type === 'teach');
  const learnSkills = skills.filter((s) => s.type === 'learn');

  const renderSkillList = (list, type) => {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={type === 'teach' ? Layers : BookOpen}
          illustration="default"
          title={type === 'teach' ? 'No teaching skills yet' : 'No learning skills yet'}
          description={
            type === 'teach'
              ? 'Add skills you feel comfortable mentoring others on.'
              : 'Add skills you want to learn to receive tailored mentor recommendations.'
          }
          action={
            <Button size="sm" variant="outline" onClick={() => openAddModal(type)}>
              <Plus className="h-4 w-4" />
              Add {type === 'teach' ? 'Teaching' : 'Learning'} Skill
            </Button>
          }
        />
      );
    }

    return (
      <div className="space-y-3">
        {list.map((skill) => (
          <Card key={skill._id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <SkillDomainIcon
                  categoryName={skill.category?.name}
                  skillName={skill.name}
                  size="sm"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#172033] dark:text-white">{skill.name}</h3>
                    <Badge variant={type === 'teach' ? 'indigo' : 'neutral'}>
                      {skill.category?.name || 'Category'}
                    </Badge>
                    <Badge variant="neutral" className="capitalize">
                      {skill.proficiencyLevel}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                    {skill.yearsOfExperience || 0} years experience
                  </p>
                  {skill.description && (
                    <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300">
                      {skill.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => openEditModal(skill)}
                  aria-label="Edit skill"
                  className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(skill)}
                  aria-label="Delete skill"
                  className="rounded-lg p-1.5 text-[#64748B] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        image="/images/skills-workshop.jpg"
        imageAlt="Skill tracks and notes"
        eyebrow="Skill Portfolio"
        title="My Skills"
        subtitle={
          mode === 'both'
            ? 'Manage the skills you can mentor others on and the skills you are actively learning.'
            : canTeach
            ? 'Manage the skills you teach and mentor learners on.'
            : 'Manage the skills you are actively learning to receive tailored mentor matches.'
        }
        rightContent={
          <div className="flex flex-wrap gap-2">
            {canLearn && (
              <Button
                variant={canTeach ? 'outline' : 'hero'}
                onClick={() => openAddModal('learn')}
                className={
                  canTeach ? 'border-white/30 bg-white/10 text-white hover:bg-white/20' : ''
                }
              >
                <Plus className="h-4 w-4" />
                Add Skill to Learn
              </Button>
            )}
            {canTeach && (
              <Button variant="hero" onClick={() => openAddModal('teach')}>
                <Plus className="h-4 w-4" />
                Add Skill to Teach
              </Button>
            )}
          </div>
        }
      />

      <div className={mode === 'both' ? 'grid gap-6 lg:grid-cols-2' : 'grid gap-6'}>
        {canTeach && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <Layers className="h-4.5 w-4.5 text-[#4338CA]" />
              Skills I Can Teach ({teachSkills.length})
            </h2>
            {renderSkillList(teachSkills, 'teach')}
          </section>
        )}

        {canLearn && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#172033] dark:text-white">
              <BookOpen className="h-4.5 w-4.5 text-[#4338CA]" />
              Skills I Want to Learn ({learnSkills.length})
            </h2>
            {renderSkillList(learnSkills, 'learn')}
          </section>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSkill(null);
        }}
        title={editingSkill ? 'Edit Skill' : 'Add Skill'}
      >
        <form onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Skill Name"
              placeholder="e.g. React, Python, Public Speaking"
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <Select label="Skill Type" required {...register('type')}>
              {(canTeach || editingSkill?.type === 'teach') && (
                <option value="teach">I Can Teach This</option>
              )}
              {(canLearn || editingSkill?.type === 'learn') && (
                <option value="learn">I Want to Learn This</option>
              )}
            </Select>
            <Select
              label="Category"
              required
              error={errors.category?.message}
              {...register('category')}
            >
              <option value="">Select category...</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </Select>
            <Select label="Proficiency Level" required {...register('proficiencyLevel')}>
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Years of Experience"
            type="number"
            min="0"
            max="50"
            error={errors.yearsOfExperience?.message}
            {...register('yearsOfExperience')}
          />

          <Textarea
            label="Description"
            rows={3}
            placeholder="Describe what you can teach or what specific aspects you want to learn..."
            {...register('description')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editingSkill ? 'Save Changes' : 'Add Skill'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        loading={deleteMutation.isPending}
        title="Remove skill?"
        description={`Are you sure you want to remove "${deleteTarget?.name}" from your profile?`}
        confirmLabel="Remove"
      />
    </div>
  );
};
