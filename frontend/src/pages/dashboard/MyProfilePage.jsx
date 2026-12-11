import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { userService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { DAYS_OF_WEEK, EXPERIENCE_LEVELS, TIME_SLOTS, USER_MODES } from '../../utils/constants';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { AdminProfileView } from '../../components/profile/AdminProfileView';
import { ProfilePhotoModal } from '../../components/profile/ProfilePhotoModal';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(100),
  mode: z.enum(['mentor', 'learner', 'both']),
  headline: z.string().max(140).optional(),
  professionOrEducation: z.string().max(150).optional(),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
  yearsOfExperience: z.coerce.number().min(0).max(60),
  bio: z.string().max(1200).optional(),
  interestsText: z.string().optional(),
  timezone: z.string().max(60).optional(),
  availabilityNotes: z.string().max(250).optional(),
});

export const MyProfilePage = () => {
  const { user, isAdmin, refreshAuth } = useAuth();
  const toast = useToast();

  if (isAdmin) {
    return <AdminProfileView />;
  }

  const [days, setDays] = useState(user?.availability?.days || []);
  const [timeSlots, setTimeSlots] = useState(user?.availability?.timeSlots || []);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName || '',
        mode: user.mode || 'learner',
        headline: user.headline || '',
        professionOrEducation: user.professionOrEducation || '',
        experienceLevel: user.experienceLevel || 'beginner',
        yearsOfExperience: user.yearsOfExperience || 0,
        bio: user.bio || '',
        interestsText: (user.interests || []).join(', '),
        timezone: user.availability?.timezone || 'UTC',
        availabilityNotes: user.availability?.notes || '',
      });
      setDays(user.availability?.days || []);
      setTimeSlots(user.availability?.timeSlots || []);
    }
  }, [user, reset]);

  const currentMode = watch('mode');

  const toggleArr = (arr, setArr, val) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSavePhoto = async (dataUrl) => {
    setPhotoSaving(true);
    try {
      await userService.updateProfile({ profileImage: dataUrl });
      await refreshAuth();
      toast.success(dataUrl ? 'Profile picture updated!' : 'Profile picture removed.');
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    } finally {
      setPhotoSaving(false);
    }
  };

  const onSubmit = async (values) => {
    try {
      const interests = (values.interestsText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await userService.updateProfile({
        fullName: values.fullName,
        mode: values.mode,
        headline: values.headline || '',
        professionOrEducation: values.professionOrEducation || '',
        experienceLevel: values.experienceLevel,
        yearsOfExperience: values.yearsOfExperience,
        bio: values.bio || '',
        interests,
        availability: {
          days,
          timeSlots,
          timezone: values.timezone || 'UTC',
          notes: values.availabilityNotes || '',
        },
      });
      await refreshAuth();
      toast.success(res.message || 'Profile updated successfully!');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        image="/images/login-workspace.jpg"
        imageAlt="Personal profile workspace"
        eyebrow="Member Settings"
        title="My Profile"
        subtitle="Keep your professional background, mentorship mode, and weekly availability up to date for better matches."
        rightContent={
          <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-2.5 text-center backdrop-blur-md">
            <p className="font-display text-2xl font-extrabold text-white tabular-nums">
              {user?.profileCompletion ?? 0}%
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
              Profile Complete
            </p>
          </div>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="p-6">
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              aria-label="Update profile picture"
              className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] focus-visible:ring-offset-2 cursor-pointer"
            >
              <Avatar
                src={user?.profileImage}
                name={user?.fullName}
                size="xl"
                className="transition-opacity group-hover:opacity-80"
              />
              <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#4338CA] text-white shadow-md transition-transform group-hover:scale-105 dark:border-slate-900">
                <Camera className="h-3.5 w-3.5" />
              </span>
            </button>
            <div>
              <h2 className="text-base font-semibold text-[#172033] dark:text-white">
                {user?.fullName}
              </h2>
              <p className="text-xs text-[#64748B]">{user?.email}</p>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline cursor-pointer dark:text-indigo-400"
              >
                <Camera className="h-3 w-3" />
                Change photo (Camera or Library)
              </button>
            </div>
          </div>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-[#172033] dark:text-slate-300">
              Participation Mode
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              {USER_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setValue('mode', m.value)}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    currentMode === m.value
                      ? 'border-[#4338CA] bg-[#EEF2FF] dark:border-indigo-400 dark:bg-indigo-950/40'
                      : 'border-[#E5E7EB] hover:bg-[#F8F9FC] dark:border-slate-700'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#172033] dark:text-white">{m.label}</p>
                  <p className="mt-0.5 text-xs text-[#64748B]">{m.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              required
              error={errors.fullName?.message}
              {...register('fullName')}
            />
            <Input
              label="Education or Profession"
              placeholder="e.g. Senior Product Designer at Acme"
              error={errors.professionOrEducation?.message}
              {...register('professionOrEducation')}
            />
            <div className="sm:col-span-2">
              <Input
                label="Professional Headline"
                placeholder="e.g. Staff Backend Engineer mentoring Go & APIs"
                error={errors.headline?.message}
                {...register('headline')}
              />
            </div>
            <Select label="Experience Level" {...register('experienceLevel')}>
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
            <Input
              label="Years of Experience"
              type="number"
              min="0"
              max="60"
              {...register('yearsOfExperience')}
            />
          </div>

          <div className="mt-4 space-y-4">
            <Textarea label="Bio" rows={4} {...register('bio')} />
            <Input
              label="Interests (comma-separated)"
              placeholder="React, System Design, Cloud Architecture"
              {...register('interestsText')}
            />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 font-display text-base font-semibold text-[#172033] dark:text-white">
            Availability Preferences
          </h2>

          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                Available Days
              </p>
              <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleArr(days, setDays, d)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      days.includes(d)
                        ? 'border-[#4338CA] bg-[#4338CA] text-white'
                        : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                Preferred Time Slots
              </p>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleArr(timeSlots, setTimeSlots, slot)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      timeSlots.includes(slot)
                        ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Timezone" placeholder="UTC-5" {...register('timezone')} />
              <Input
                label="Availability Notes"
                placeholder="e.g. Prefer 45-min sessions"
                {...register('availabilityNotes')}
              />
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={isSubmitting}>
            <Save className="h-4 w-4" />
            Save Changes
          </Button>
        </div>
      </form>

      <ProfilePhotoModal
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        currentImage={user?.profileImage}
        userName={user?.fullName}
        isUploading={photoSaving}
        onSavePhoto={handleSavePhoto}
      />
    </div>
  );
};
