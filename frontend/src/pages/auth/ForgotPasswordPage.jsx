import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';
import { loadGoogleIdentityScript } from '../../components/auth/GoogleAuthButton';

const ENV_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export const ForgotPasswordPage = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('email'); // 'email' | 'otp' | 'google-new-password'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [googleAccessToken, setGoogleAccessToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { data: googleConfig, refetch: refetchGoogleConfig } = useQuery({
    queryKey: ['google-auth-config'],
    queryFn: async () => {
      const { data } = await api.get('/auth/google/config');
      return data;
    },
    staleTime: 300000,
    retry: 1,
  });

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

  const handleVerifyWithGoogle = async () => {
    setErrorMsg('');
    let clientId = ENV_CLIENT_ID || googleConfig?.clientId || '';
    if (!clientId) {
      const latest = await refetchGoogleConfig();
      clientId = ENV_CLIENT_ID || latest.data?.clientId || '';
    }

    if (!clientId) {
      const msg = 'Google verification requires GOOGLE_CLIENT_ID to be configured on Vercel.';
      setErrorMsg(msg);
      toast.info(msg);
      return;
    }

    setGoogleLoading(true);
    try {
      const google = await loadGoogleIdentityScript();
      if (!google?.accounts?.oauth2) {
        throw new Error('Google Sign-In failed to initialize');
      }

      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: (tokenResponse) => {
          setGoogleLoading(false);
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            if (tokenResponse?.error !== 'popup_closed_by_user') {
              toast.error('Google verification was cancelled or failed.');
            }
            return;
          }
          setGoogleAccessToken(tokenResponse.access_token);
          setNewPassword('');
          setConfirmPassword('');
          setErrorMsg('');
          setStep('google-new-password');
          toast.success('Google account verified! Set your new password below.');
        },
        error_callback: (err) => {
          setGoogleLoading(false);
          if (err?.type === 'popup_failed_to_open') {
            toast.error('Popup was blocked by your browser. Please allow popups and try again.');
          }
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (error) {
      setGoogleLoading(false);
      const msg = getErrorMessage(error, 'Could not connect to Google.');
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleResetWithGoogle = async (e) => {
    e.preventDefault();
    setErrorMsg('');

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
      const { data } = await api.post('/auth/reset-password/google', {
        accessToken: googleAccessToken,
        newPassword,
      });
      toast.success(data.message || 'Password updated! Please sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Could not reset password via Google.');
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
                Recover access safely via a 6-digit email verification code or instant Google
                verification—your credits and mentorship history stay intact.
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
              {step === 'email' &&
                'Enter your registered email for a 6-digit reset code, or verify instantly with Google for Gmail accounts.'}
              {step === 'otp' &&
                `Enter the 6-digit code sent to ${email} along with your new password.`}
              {step === 'google-new-password' &&
                'Google ownership verified. Choose a new password for your SkillSwap account.'}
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

          {step === 'email' && (
            <div className="space-y-5">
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

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#E5E7EB] dark:border-slate-800" />
                <span className="mx-3 shrink-0 text-xs font-medium text-[#64748B]">
                  or reset instantly with Google
                </span>
                <div className="flex-grow border-t border-[#E5E7EB] dark:border-slate-800" />
              </div>

              <button
                type="button"
                onClick={handleVerifyWithGoogle}
                disabled={googleLoading}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#172033] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D2FE] hover:bg-[#F8F9FC] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {googleLoading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#4338CA] border-t-transparent" />
                ) : (
                  <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>
                  {googleLoading ? 'Verifying Google account...' : 'Verify with Google & Reset'}
                </span>
              </button>
            </div>
          )}

          {step === 'otp' && (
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

          {step === 'google-new-password' && (
            <form onSubmit={handleResetWithGoogle} className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                <Check className="h-4 w-4 shrink-0" />
                <span>Google account verified. Set your new password below.</span>
              </div>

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
                  Save new password
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={submitting}
                  onClick={() => {
                    setGoogleAccessToken('');
                    setErrorMsg('');
                    setStep('email');
                  }}
                >
                  Use email code instead
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
