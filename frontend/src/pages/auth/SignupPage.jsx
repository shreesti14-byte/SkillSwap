import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import { skillService } from '../../services/skillSwapService';
import { DAYS_OF_WEEK, EXPERIENCE_LEVELS, TIME_SLOTS, USER_MODES } from '../../utils/constants';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';

const signupSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  mode: z.enum(['mentor', 'learner', 'both']),
  profileImage: z.string().optional(),
  headline: z.string().max(140).optional(),
  professionOrEducation: z.string().min(2, 'Please enter your role or education'),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
  yearsOfExperience: z.coerce.number().min(0).max(60),
  bio: z.string().min(10, 'Tell the community a bit about yourself (min 10 chars)').max(1200),
  interestsText: z.string().optional(),
  referralCode: z.string().max(40).optional(),
});

export const SignupPage = () => {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [selectedDays, setSelectedDays] = useState(['Monday', 'Wednesday']);
  const [selectedSlots, setSelectedSlots] = useState(['Evening (5pm-9pm)']);
  const [teachSkills, setTeachSkills] = useState([]);
  const [learnSkills, setLearnSkills] = useState([]);

  const [draftSkill, setDraftSkill] = useState({
    type: 'learn',
    name: '',
    categoryId: '',
    proficiencyLevel: 'beginner',
    yearsOfExperience: 0,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
  });
  const categories = categoriesData?.categories || [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      mode: 'both',
      profileImage: '',
      headline: '',
      professionOrEducation: '',
      experienceLevel: 'intermediate',
      yearsOfExperience: 2,
      bio: '',
      interestsText: '',
      referralCode: new URLSearchParams(window.location.search).get('ref') || '',
    },
  });

  const currentMode = watch('mode');

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const addDraftSkill = () => {
    const catId = draftSkill.categoryId || categories[0]?._id;
    if (!draftSkill.name.trim() || !catId) {
      toast.error('Please enter a skill name and select a category.');
      return;
    }
    const item = {
      name: draftSkill.name.trim(),
      categoryId: catId,
      categoryName: categories.find((c) => c._id === catId)?.name || 'General',
      proficiencyLevel: draftSkill.proficiencyLevel,
      yearsOfExperience: Number(draftSkill.yearsOfExperience) || 0,
    };
    if (draftSkill.type === 'teach') {
      setTeachSkills((prev) => [...prev, item]);
    } else {
      setLearnSkills((prev) => [...prev, item]);
    }
    setDraftSkill((prev) => ({ ...prev, name: '' }));
  };

  const onSubmit = async (values) => {
    try {
      const interests = (values.interestsText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await signup({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        mode: values.mode,
        profileImage: values.profileImage || '',
        headline: values.headline || '',
        professionOrEducation: values.professionOrEducation,
        experienceLevel: values.experienceLevel,
        yearsOfExperience: values.yearsOfExperience,
        bio: values.bio,
        interests,
        referralCode: values.referralCode || '',
        availability: {
          days: selectedDays,
          timeSlots: selectedSlots,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        },
        teachSkills: teachSkills.map(({ categoryName: _c, ...rest }) => rest),
        learnSkills: learnSkills.map(({ categoryName: _c, ...rest }) => rest),
      });

      toast.success(
        res.creditsAwarded
          ? `Account created! You earned +${res.creditsAwarded} profile completion credits.`
          : 'Account created! Welcome to SkillSwap.'
      );
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not complete signup'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col items-center text-center">
        <SkillSwapLogo size="lg" showWordmark={false} className="mb-3" />
        <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
          Create your SkillSwap account
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
          Learn together. Grow together. Tell us how you want to participate—no forced trades.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Mode selection */}
        <Card className="p-6">
          <h2 className="text-base font-semibold text-[#172033] dark:text-white">
            1. How would you like to join?
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {USER_MODES.map((m) => {
              const active = currentMode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setValue('mode', m.value)}
                  className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#4338CA] bg-[#EEF2FF] ring-2 ring-[#4338CA]/15 dark:border-indigo-400 dark:bg-indigo-950/40'
                      : 'border-[#E5E7EB] hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#172033] dark:text-white">{m.label}</p>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{m.description}</p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Account & Professional Details */}
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-[#172033] dark:text-white">
            2. Account &amp; Background
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              placeholder="e.g. Jordan Lee"
              required
              error={errors.fullName?.message}
              {...register('fullName')}
            />
            <Input
              label="Email Address"
              type="email"
              placeholder="jordan@example.com"
              required
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Minimum 6 characters"
              required
              error={errors.password?.message}
              {...register('password')}
            />
            <Input
              label="Profile Image URL (optional)"
              placeholder="https://..."
              error={errors.profileImage?.message}
              {...register('profileImage')}
            />
            <Input
              label="Education or Profession"
              placeholder="e.g. Senior React Developer / CS Student"
              required
              error={errors.professionOrEducation?.message}
              {...register('professionOrEducation')}
            />
            <Input
              label="Professional Headline"
              placeholder="e.g. Teaching Node.js & Cloud Architecture"
              error={errors.headline?.message}
              {...register('headline')}
            />
            <Select
              label="Overall Experience Level"
              error={errors.experienceLevel?.message}
              {...register('experienceLevel')}
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </option>
              ))}
            </Select>
            <Input
              label="Years of Experience"
              type="number"
              min="0"
              max="60"
              error={errors.yearsOfExperience?.message}
              {...register('yearsOfExperience')}
            />
          </div>

          <div className="mt-4 space-y-4">
            <Textarea
              label="Short Bio"
              rows={3}
              required
              placeholder="Share your background, mentorship style, or what excites you to learn..."
              error={errors.bio?.message}
              {...register('bio')}
            />
            <Input
              label="Preferred Learning Interests (comma-separated)"
              placeholder="e.g. React, System Design, UI/UX, Public Speaking"
              hint="Used to power your personalized mentor recommendations."
              {...register('interestsText')}
            />
            <Input
              label="Referral Code (optional)"
              placeholder="e.g. AISH-E2X8"
              hint="If a SkillSwap member invited you, enter their referral code."
              {...register('referralCode')}
            />
          </div>
        </Card>

        {/* Skills Builder */}
        <Card className="p-6">
          <h2 className="text-base font-semibold text-[#172033] dark:text-white">
            3. Skills You Teach &amp; Want to Learn
          </h2>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Add skills now or manage them anytime later from My Skills.
          </p>

          <div className="mt-4 grid gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-4 dark:border-slate-800 dark:bg-slate-800/50 sm:grid-cols-5">
            <Select
              label="Goal"
              value={draftSkill.type}
              onChange={(e) => setDraftSkill((p) => ({ ...p, type: e.target.value }))}
            >
              <option value="learn">Want to Learn</option>
              <option value="teach">Can Teach</option>
            </Select>
            <Input
              label="Skill Name"
              placeholder="e.g. React"
              value={draftSkill.name}
              onChange={(e) => setDraftSkill((p) => ({ ...p, name: e.target.value }))}
            />
            <Select
              label="Category"
              value={draftSkill.categoryId || categories[0]?._id || ''}
              onChange={(e) => setDraftSkill((p) => ({ ...p, categoryId: e.target.value }))}
            >
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </Select>
            <Select
              label="Level"
              value={draftSkill.proficiencyLevel}
              onChange={(e) => setDraftSkill((p) => ({ ...p, proficiencyLevel: e.target.value }))}
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </option>
              ))}
            </Select>
            <div className="flex items-end">
              <Button type="button" variant="outline" onClick={addDraftSkill} className="w-full">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Skills I Can Teach ({teachSkills.length})
              </p>
              <div className="space-y-2">
                {teachSkills.map((s, idx) => (
                  <div
                    key={`${s.name}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-2 text-sm dark:border-indigo-900 dark:bg-indigo-950/30"
                  >
                    <div>
                      <span className="font-medium text-[#172033] dark:text-white">{s.name}</span>
                      <span className="ml-2 text-xs text-[#64748B]">
                        {s.categoryName} • {s.proficiencyLevel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTeachSkills((p) => p.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${s.name}`}
                      className="text-[#64748B] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Skills I Want to Learn ({learnSkills.length})
              </p>
              <div className="space-y-2">
                {learnSkills.map((s, idx) => (
                  <div
                    key={`${s.name}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800/40"
                  >
                    <div>
                      <span className="font-medium text-[#172033] dark:text-white">{s.name}</span>
                      <span className="ml-2 text-xs text-[#64748B]">
                        {s.categoryName} • {s.proficiencyLevel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLearnSkills((p) => p.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${s.name}`}
                      className="text-[#64748B] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Availability */}
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-[#172033] dark:text-white">
            4. Weekly Availability
          </h2>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                Available Days
              </p>
              <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map((day) => {
                  const active = selectedDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleItem(selectedDays, setSelectedDays, day)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#4338CA] bg-[#4338CA] text-white'
                          : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                Preferred Time Slots
              </p>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => {
                  const active = selectedSlots.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleItem(selectedSlots, setSelectedSlots, slot)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                          : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#4338CA] hover:underline dark:text-indigo-400">
              Sign in
            </Link>
          </p>
          <Button type="submit" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
            <UserPlus className="h-4 w-4" />
            Create SkillSwap Account
          </Button>
        </div>
      </form>
    </div>
  );
};
