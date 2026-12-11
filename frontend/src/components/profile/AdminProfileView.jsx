import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
  Mail,
  MapPin,
  Save,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminService, userService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/constants';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Input, Textarea } from '../common/FormControls';
import { PageHeroBanner } from '../common/PageHeroBanner';
import { ProfilePhotoModal } from './ProfilePhotoModal';

const adminProfileSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(100),
  designation: z.string().max(120).optional(),
  company: z.string().max(120).optional(),
  professionOrEducation: z.string().max(150).optional(),
  location: z.string().max(120).optional(),
  timezone: z.string().max(60).optional(),
  headline: z.string().max(140).optional(),
  bio: z.string().max(1200).optional(),
  linkedin: z.string().max(300).optional(),
  github: z.string().max(300).optional(),
  portfolio: z.string().max(300).optional(),
});

const ADMIN_PRIVILEGES = [
  'Create, activate, suspend, and manage user accounts & roles',
  'Triage moderation reports and resolve mentorship or session disputes',
  'Adjust community credits, reward rules, levels, and achievement badges',
  'Audit platform mentorship activity and enforce community guidelines',
];

export const AdminProfileView = () => {
  const { user, refreshAuth } = useAuth();
  const toast = useToast();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);

  const { data: dashData } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
    staleTime: 60000,
  });

  const stats = dashData?.stats || {};

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(adminProfileSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName || '',
        designation: user.designation || '',
        company: user.company || '',
        professionOrEducation: user.professionOrEducation || '',
        location: user.location || '',
        timezone: user.availability?.timezone || 'UTC',
        headline: user.headline || '',
        bio: user.bio || '',
        linkedin: user.socialLinks?.linkedin || '',
        github: user.socialLinks?.github || '',
        portfolio: user.socialLinks?.portfolio || '',
      });
    }
  }, [user, reset]);

  const handleSavePhoto = async (dataUrl) => {
    setPhotoSaving(true);
    try {
      await userService.updateProfile({ profileImage: dataUrl });
      await refreshAuth();
      toast.success(dataUrl ? 'Admin profile picture updated!' : 'Profile picture removed.');
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    } finally {
      setPhotoSaving(false);
    }
  };

  const onSubmit = async (values) => {
    try {
      const res = await userService.updateProfile({
        fullName: values.fullName.trim(),
        designation: values.designation?.trim() || '',
        company: values.company?.trim() || '',
        professionOrEducation: values.professionOrEducation?.trim() || '',
        location: values.location?.trim() || '',
        headline: values.headline?.trim() || '',
        bio: values.bio?.trim() || '',
        availability: {
          days: user?.availability?.days || [],
          timeSlots: user?.availability?.timeSlots || [],
          timezone: values.timezone?.trim() || 'UTC',
          notes: user?.availability?.notes || '',
        },
        socialLinks: {
          linkedin: values.linkedin?.trim() || '',
          github: values.github?.trim() || '',
          portfolio: values.portfolio?.trim() || '',
        },
      });
      await refreshAuth();
      toast.success(res.message || 'Admin profile updated successfully!');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        image="/images/login-workspace.jpg"
        imageAlt="Administrator profile workspace"
        eyebrow="Administrator Profile"
        title={user?.fullName || 'Platform Administrator'}
        subtitle="Manage your administrator identity, governance details, and platform oversight overview."
        rightContent={
          <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/15 px-4 py-3 text-left backdrop-blur-md">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-100">
                Access Level
              </p>
              <p className="font-display text-sm font-bold text-white">
                Platform Administrator
              </p>
            </div>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Admin Identity & Privileges */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="p-6">
            <div className="flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                aria-label="Update admin profile picture"
                className="group relative cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] focus-visible:ring-offset-2"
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

              <h2 className="mt-4 font-display text-lg font-bold text-[#172033] dark:text-white">
                {user?.fullName}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#64748B] dark:text-slate-400">
                {user?.designation || user?.professionOrEducation || 'Platform Administrator'}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                <Badge variant="indigo">
                  <ShieldCheck className="h-3 w-3" />
                  Admin
                </Badge>
                <Badge variant={user?.status === 'active' ? 'emerald' : 'rose'}>
                  {user?.status === 'active' ? 'Active Account' : user?.status || 'Active'}
                </Badge>
              </div>

              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="mt-3 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
              >
                <Camera className="h-3 w-3" />
                Change photo
              </button>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#E5E7EB] pt-5 text-xs dark:border-slate-800">
              <div className="flex items-center gap-2.5 text-[#475569] dark:text-slate-300">
                <Mail className="h-4 w-4 shrink-0 text-[#64748B]" />
                <span className="truncate">{user?.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#475569] dark:text-slate-300">
                <KeyRound className="h-4 w-4 shrink-0 text-[#64748B]" />
                <span>
                  Auth:{' '}
                  {user?.authProvider === 'google' ? 'Google OAuth' : 'Email & Password'}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[#475569] dark:text-slate-300">
                <Building2 className="h-4 w-4 shrink-0 text-[#64748B]" />
                <span className="truncate">
                  {user?.company || 'SkillSwap Operations'}
                </span>
              </div>
              {user?.location && (
                <div className="flex items-center gap-2.5 text-[#475569] dark:text-slate-300">
                  <MapPin className="h-4 w-4 shrink-0 text-[#64748B]" />
                  <span className="truncate">{user.location}</span>
                </div>
              )}
              <div className="flex items-center gap-2.5 text-[#475569] dark:text-slate-300">
                <Clock className="h-4 w-4 shrink-0 text-[#64748B]" />
                <span>Timezone: {user?.availability?.timezone || 'UTC'}</span>
              </div>
              {user?.createdAt && (
                <div className="flex items-center gap-2.5 text-[#475569] dark:text-slate-300">
                  <Calendar className="h-4 w-4 shrink-0 text-[#64748B]" />
                  <span>Admin since {formatDate(user.createdAt)}</span>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-[#4338CA] dark:text-indigo-400" />
              <h3 className="font-display text-sm font-bold text-[#172033] dark:text-white">
                Administrator Privileges
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {ADMIN_PRIVILEGES.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
              <Link to="/admin">
                <Button variant="outline" size="sm" className="w-full justify-between">
                  Open Admin Control Center
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        {/* Right Column: Oversight Snapshot + Editable Admin Form */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#172033] dark:text-white">
                  Platform Oversight Snapshot
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Live summary across community members, mentorships, and moderation queues.
                </p>
              </div>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
              >
                Manage Platform
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  <Users className="h-3.5 w-3.5 text-[#4338CA] dark:text-indigo-400" />
                  Total Users
                </div>
                <p className="mt-1 font-display text-xl font-bold text-[#172033] tabular-nums dark:text-white">
                  {stats.totalUsers ?? '—'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Active Mentorships
                </div>
                <p className="mt-1 font-display text-xl font-bold text-[#172033] tabular-nums dark:text-white">
                  {stats.activeMentorships ?? '—'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Open Reports
                </div>
                <p className="mt-1 font-display text-xl font-bold text-[#172033] tabular-nums dark:text-white">
                  {stats.openReports ?? '—'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  <Globe className="h-3.5 w-3.5 text-[#4338CA] dark:text-indigo-400" />
                  Total Sessions
                </div>
                <p className="mt-1 font-display text-xl font-bold text-[#172033] tabular-nums dark:text-white">
                  {stats.totalSessions ?? '—'}
                </p>
              </div>
            </div>
          </Card>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <Card className="p-6">
              <h2 className="mb-1 font-display text-base font-bold text-[#172033] dark:text-white">
                Administrator Details
              </h2>
              <p className="mb-5 text-xs text-[#64748B] dark:text-slate-400">
                Update your public administrator name, title, and governance contact details.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  required
                  error={errors.fullName?.message}
                  {...register('fullName')}
                />
                <Input
                  label="Admin Designation / Title"
                  placeholder="e.g. Platform Operations Lead"
                  error={errors.designation?.message}
                  {...register('designation')}
                />
                <Input
                  label="Organization / Team"
                  placeholder="e.g. SkillSwap Operations"
                  error={errors.company?.message}
                  {...register('company')}
                />
                <Input
                  label="Official Role / Position"
                  placeholder="e.g. VP of Community, SkillSwap"
                  error={errors.professionOrEducation?.message}
                  {...register('professionOrEducation')}
                />
                <Input
                  label="Location"
                  placeholder="e.g. San Francisco, CA"
                  error={errors.location?.message}
                  {...register('location')}
                />
                <Input
                  label="Timezone"
                  placeholder="e.g. UTC-5"
                  error={errors.timezone?.message}
                  {...register('timezone')}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Admin Headline"
                    placeholder="e.g. Platform Operations Lead & Community Governance"
                    error={errors.headline?.message}
                    {...register('headline')}
                  />
                </div>
              </div>

              <div className="mt-4">
                <Textarea
                  label="Governance Bio & Responsibilities"
                  rows={4}
                  placeholder="Describe your administrative scope and community governance focus..."
                  {...register('bio')}
                />
              </div>

              <div className="mt-5 border-t border-[#E5E7EB] pt-5 dark:border-slate-800">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Reference Links (Optional)
                </h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="LinkedIn"
                    placeholder="https://linkedin.com/in/..."
                    {...register('linkedin')}
                  />
                  <Input
                    label="GitHub"
                    placeholder="https://github.com/..."
                    {...register('github')}
                  />
                  <Input
                    label="Website"
                    placeholder="https://..."
                    {...register('portfolio')}
                  />
                </div>
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" size="lg" loading={isSubmitting}>
                <Save className="h-4 w-4" />
                Save Admin Profile
              </Button>
            </div>
          </form>
        </div>
      </div>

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
