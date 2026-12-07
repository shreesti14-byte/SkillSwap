import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import { USER_MODES } from '../../utils/constants';
import { Button } from '../../components/common/Button';
import { Input, Select } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton';

const signupFormSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name').max(100),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Use at least 6 characters for your password').max(100),
  mode: z.enum(['learner', 'mentor', 'both']),
  referralCode: z.string().max(40).optional(),
});

export const SignupPage = () => {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(window.location.search);
  const initialRef = searchParams.get('ref') || '';
  const queryMode = searchParams.get('mode');
  const initialMode = ['learner', 'mentor', 'both'].includes(queryMode) ? queryMode : 'learner';

  const [showReferralInput, setShowReferralInput] = useState(Boolean(initialRef));

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      mode: initialMode,
      referralCode: initialRef,
    },
  });

  useEffect(() => {
    if (initialRef) setShowReferralInput(true);
  }, [initialRef]);

  const onSubmit = async (values) => {
    try {
      const res = await signup({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        mode: values.mode,
        referralCode: values.referralCode?.trim() || '',
      });
      const firstName = values.fullName.trim().split(/\s+/)[0];
      toast.success(
        res.creditsAwarded
          ? `Welcome, ${firstName}! Earned +${res.creditsAwarded} credits.`
          : `Welcome to SkillSwap, ${firstName}!`
      );
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Could not create your account');
      setError('root', { message: msg });
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-white dark:bg-slate-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl lg:grid-cols-12">
        {/* Left Side: Full-Bleed Architectural Photo Panel */}
        <div className="hidden p-6 lg:col-span-5 lg:flex">
          <div className="relative flex w-full flex-col justify-end overflow-hidden rounded-3xl border border-[#E5E7EB] dark:border-slate-800">
            <img
              src="/images/signup-learning.jpg"
              alt="Learner smiling at a sunlit study desk with laptop and notebook"
              className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-1000 ease-out hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#172033]/85 via-[#172033]/25 to-transparent" />
            <div className="relative z-10 p-8 text-white">
              <SkillSwapLogo size="sm" variant="inverse" showTagline />
              <p className="mt-4 text-sm leading-relaxed text-slate-100/95">
                &ldquo;Having someone review my actual code and weekly goals turned scattered
                tutorials into real shipped work.&rdquo;
              </p>
              <p className="mt-2 text-xs font-medium text-indigo-200">
                SkillSwap Community • Mentors &amp; Learners
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Streamlined Signup Form */}
        <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-7 lg:px-16">
          <div className="mx-auto w-full max-w-md animate-fade-soft">
            {/* Mobile compact photo */}
            <div className="mb-6 overflow-hidden rounded-2xl border border-[#E5E7EB] lg:hidden">
              <img
                src="/images/signup-learning.jpg"
                alt="Learner smiling at a sunlit study desk"
                className="h-44 w-full object-cover object-top"
              />
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-[#172033] dark:text-white">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
              Choose whether you&apos;re joining as a Learner, Mentor, or Both—you can customize
              your skills, bio, and availability anytime after signing in.
            </p>

            <div className="mt-6 space-y-4">
              <GoogleAuthButton
                mode={watch('mode') || 'learner'}
                referralCode={watch('referralCode') || ''}
                label="Continue with Google"
              />

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#E5E7EB] dark:border-slate-800" />
                <span className="mx-3 shrink-0 text-xs font-medium text-[#64748B]">
                  or continue with email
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
                label="Full name"
                placeholder="Shreesti Panda"
                required
                error={errors.fullName?.message}
                {...register('fullName')}
              />

              <Input
                label="Email address"
                type="email"
                placeholder="you@example.com"
                required
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Password"
                type="password"
                placeholder="At least 6 characters"
                required
                error={errors.password?.message}
                {...register('password')}
              />

              <Select
                label="How would you like to join?"
                required
                error={errors.mode?.message}
                {...register('mode')}
              >
                {USER_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} — {m.description}
                  </option>
                ))}
              </Select>

              <div>
                {!showReferralInput ? (
                  <button
                    type="button"
                    onClick={() => setShowReferralInput(true)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline dark:text-indigo-400"
                  >
                    Have a referral code?
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Input
                    label="Referral code (optional)"
                    placeholder="e.g. AISH-E2X8"
                    error={errors.referralCode?.message}
                    {...register('referralCode')}
                  />
                )}
              </div>

              <div className="pt-2">
                <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
                  Create account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-[#64748B] dark:text-slate-400">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
