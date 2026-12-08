import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';

export const ForgotPasswordPage = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('email'); // 'email' | 'otp' (only used when emailConfigured is true)
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { data: resetConfig } = useQuery({
    queryKey: ['forgot-password-config'],
    queryFn: async () => {
      const { data } = await api.get('/auth/forgot-password/config');
      return data;
    },
    staleTime: 300000,
    retry: 1,
  });

  const emailConfigured = Boolean(resetConfig?.emailConfigured);

  const handleDirectReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password/direct', {
        email: trimmedEmail,
        newPassword,
      });
      toast.success(data.message || 'Password updated! You can now sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Could not reset password.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: trimmedEmail });
      toast.success(data.message || 'Verification code sent!');
      setStep('otp');
    } catch (error) {
      const msg = getErrorMessage(error, 'Could not send reset code.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetWithOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      toast.success(data.message || 'Password updated! Please sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Could not reset password.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-white dark:bg-slate-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-10">
        {/* Left Visual Panel */}
        <div className="hidden lg:col-span-5 lg:block">
          <div className="relative overflow-hidden rounded-[28px] bg-[#13256B] shadow-[0_20px_50px_rgba(19,37,107,0.16)]">
            <img
              src="/images/login-workspace.jpg"
              alt="Practitioner working in a calm workspace"
              className="animate-hero-zoom aspect-[4/5] w-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#172033]/35 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-7 text-white">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-md">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                Account Recovery
              </div>
              <p className="font-display text-lg font-semibold leading-snug">
                Forgot your password? Set a new one in seconds and get right back to your sessions,
                milestones, and credits.
              </p>
            </div>
          </div>
        </div>

        {/* Right Recovery Form */}
        <div className="animate-fade-soft mx-auto w-full max-w-md lg:col-span-7">
          <Link
            to="/login"
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#4338CA] dark:text-slate-400 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign in
          </Link>

          <div className="mb-6">
            <SkillSwapLogo size="md" showWordmark={false} className="mb-4" />
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#172033] dark:text-white">
              Reset your password
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
              {!emailConfigured
                ? 'Enter your registered email and choose a new password to regain access immediately.'
                : step === 'email'
                ? 'Enter your registered email address and we will send a 6-digit verification code.'
                : `Enter the 6-digit code sent to ${email} along with your new password.`}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          {!emailConfigured ? (
            <form onSubmit={handleDirectReset} className="space-y-4">
              <Input
                label="Registered email address"
                type="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <Input
                label="New password"
                type="password"
                placeholder="At least 6 characters"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              <Input
                label="Confirm new password"
                type="password"
                placeholder="Re-enter new password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <div className="pt-1">
                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  <KeyRound className="h-4 w-4" />
                  Reset Password
                </Button>
              </div>
            </form>
          ) : step === 'email' ? (
            <div className="space-y-4">
              <form onSubmit={handleRequestCode} className="space-y-4">
                <Input
                  label="Registered email address"
                  type="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  <Mail className="h-4 w-4" />
                  Send 6-digit reset code
                </Button>
              </form>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setStep('otp');
                  }}
                  className="cursor-pointer text-xs font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
                >
                  Already have a 6-digit code?
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleResetWithOtp} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <Input
                label="6-digit verification code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="e.g. 482910"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />

              <Input
                label="New password"
                type="password"
                placeholder="At least 6 characters"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              <Input
                label="Confirm new password"
                type="password"
                placeholder="Re-enter new password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <div className="flex flex-col gap-2.5 pt-1">
                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  <KeyRound className="h-4 w-4" />
                  Update password
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={submitting}
                  onClick={() => {
                    setErrorMsg('');
                    setStep('email');
                  }}
                >
                  Request a new code
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
