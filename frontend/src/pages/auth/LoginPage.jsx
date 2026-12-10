import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const LoginPage = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await login(values);
      toast.success('Signed in to SkillSwap!');
      const target = res?.user?.role === 'admin' ? '/admin' : from;
      navigate(target, { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Login failed');
      setError('root', { message: msg });
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-white dark:bg-slate-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-10">
        {/* Left Editorial Photo Panel */}
        <div className="hidden lg:col-span-5 lg:block">
          <div className="relative overflow-hidden rounded-[28px] bg-[#13256B] shadow-[0_20px_50px_rgba(19,37,107,0.16)]">
            <img
              src="/images/login-workspace.jpg"
              alt="Practitioner working in a sunlit minimalist study space"
              className="animate-hero-zoom aspect-[4/5] w-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#172033]/35 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-7 text-white">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-md">
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                Live Mentorship Workspaces
              </div>
              <p className="font-display text-lg font-semibold leading-snug">
                Pick up right where you left off—your sessions, milestones, and community credits
                stay synced in one calm space.
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex -space-x-2">
                  <img
                    src="/avatars/marcus-chen.jpg"
                    alt="Marcus Chen"
                    className="h-7 w-7 rounded-full border-2 border-[#172033] object-cover"
                  />
                  <img
                    src="/avatars/priya-nair.jpg"
                    alt="Priya Nair"
                    className="h-7 w-7 rounded-full border-2 border-[#172033] object-cover"
                  />
                  <img
                    src="/avatars/sofia-alvarez.jpg"
                    alt="Sofia Alvarez"
                    className="h-7 w-7 rounded-full border-2 border-[#172033] object-cover"
                  />
                </div>
                <span className="text-xs text-white/85">Active practitioners waiting inside</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Clean Sign-in Form */}
        <div className="animate-fade-soft mx-auto w-full max-w-md lg:col-span-7">
          <div className="mb-7">
            <SkillSwapLogo size="md" showWordmark={false} className="mb-4" />
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#172033] dark:text-white">
              Welcome back
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
              Sign in to manage your 1:1 sessions, track milestones, and connect with mentors.
            </p>
          </div>

          <div className="space-y-4">
            <GoogleAuthButton redirectTo={from} />

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E5E7EB] dark:border-slate-800" />
              <span className="mx-3 shrink-0 text-xs font-medium text-[#64748B]">
                or sign in with email
              </span>
              <div className="flex-grow border-t border-[#E5E7EB] dark:border-slate-800" />
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
            {errors.root && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300"
              >
                {errors.root.message}
              </div>
            )}

            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              required
              error={errors.email?.message}
              {...register('email')}
            />

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#172033] dark:text-slate-200"
                >
                  Password <span className="text-rose-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                required
                error={errors.password?.message}
                {...register('password')}
              />
            </div>

            <div className="pt-1">
              <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
                <LogIn className="h-4 w-4" />
                Sign in to SkillSwap
              </Button>
            </div>
          </form>

          <p className="mt-6 text-sm text-[#64748B] dark:text-slate-400">
            New to SkillSwap?{' '}
            <Link to="/signup" className="font-semibold text-[#4338CA] hover:underline dark:text-indigo-400">
              Create a free account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
