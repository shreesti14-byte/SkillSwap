import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { USER_MODES } from '../../utils/constants';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';

const ENV_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export const loadGoogleIdentityScript = () =>
  new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google);
      return;
    }

    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      if (existing.dataset.loaded === 'true' && window.google?.accounts?.oauth2) {
        resolve(window.google);
        return;
      }
      if (existing.dataset.error === 'true') {
        existing.remove();
      } else {
        existing.addEventListener('load', () => resolve(window.google), { once: true });
        existing.addEventListener(
          'error',
          () => reject(new Error('Failed to load Google Sign-In')),
          { once: true }
        );
        return;
      }
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve(window.google);
    };
    script.onerror = () => {
      script.dataset.error = 'true';
      script.remove();
      reject(new Error('Failed to load Google Identity Services script'));
    };
    document.head.appendChild(script);
  });

export const GoogleAuthButton = ({
  mode = 'learner',
  referralCode = '',
  redirectTo = '/dashboard',
  label = 'Continue with Google',
}) => {
  const { googleLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [pendingOnboarding, setPendingOnboarding] = useState(null);
  const [selectedMode, setSelectedMode] = useState(mode || 'learner');
  const [completingRole, setCompletingRole] = useState(false);

  const { data: configData, refetch: refetchConfig } = useQuery({
    queryKey: ['google-auth-config'],
    queryFn: async () => {
      const { data } = await api.get('/auth/google/config');
      return data;
    },
    staleTime: 300000,
    retry: 1,
  });

  const handleGoogleClick = async () => {
    let clientId = ENV_CLIENT_ID || configData?.clientId || '';
    if (!clientId) {
      const latest = await refetchConfig();
      clientId = ENV_CLIENT_ID || latest.data?.clientId || '';
    }

    if (!clientId) {
      toast.info(
        'Google Sign-In requires GOOGLE_CLIENT_ID to be set in Vercel Environment Variables.'
      );
      return;
    }

    setLoading(true);
    try {
      const google = await loadGoogleIdentityScript();
      if (!google?.accounts?.oauth2) {
        throw new Error('Google Sign-In failed to initialize');
      }

      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            setLoading(false);
            if (tokenResponse?.error !== 'popup_closed_by_user') {
              toast.error('Google Sign-In was cancelled or failed.');
            }
            return;
          }

          try {
            const res = await googleLogin({
              accessToken: tokenResponse.access_token,
              confirmRole: false,
              mode,
              referralCode,
            });

            if (res?.needsRoleSelection && res?.pendingGoogleToken) {
              setSelectedMode(mode || 'learner');
              setPendingOnboarding({
                pendingGoogleToken: res.pendingGoogleToken,
                profile: res.profile || {},
              });
              return;
            }

            toast.success(res.message || 'Signed in with Google!');
            const target = res?.user?.role === 'admin' ? '/admin' : redirectTo;
            navigate(target, { replace: true });
          } catch (err) {
            toast.error(getErrorMessage(err, 'Unable to sign in with Google'));
          } finally {
            setLoading(false);
          }
        },
        error_callback: (err) => {
          setLoading(false);
          if (err?.type === 'popup_failed_to_open') {
            toast.error('Popup was blocked by your browser. Please allow popups and try again.');
          }
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      setLoading(false);
      toast.error(getErrorMessage(err, 'Could not connect to Google Sign-In'));
    }
  };

  const handleConfirmRole = async () => {
    if (!pendingOnboarding?.pendingGoogleToken) return;
    setCompletingRole(true);
    try {
      const res = await googleLogin({
        pendingGoogleToken: pendingOnboarding.pendingGoogleToken,
        confirmRole: true,
        mode: selectedMode,
        referralCode,
      });
      setPendingOnboarding(null);
      toast.success(res.message || 'Welcome to SkillSwap!');
      const target = res?.user?.role === 'admin' ? '/admin' : redirectTo;
      navigate(target, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not complete Google signup'));
    } finally {
      setCompletingRole(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleGoogleClick}
        disabled={loading}
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#172033] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D2FE] hover:bg-[#F8F9FC] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
      >
        {loading ? (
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
        <span>{loading ? 'Connecting to Google...' : label}</span>
      </button>

      {/* First-Time Google Signup: Single Question (Learner / Mentor / Both) */}
      {pendingOnboarding && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose how you want to join SkillSwap"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/40 p-4 backdrop-blur-md animate-fade-soft"
        >
          <div className="animate-modal-pop w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar
                  src={pendingOnboarding.profile?.profileImage}
                  name={pendingOnboarding.profile?.fullName}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold text-[#172033] dark:text-white">
                    {pendingOnboarding.profile?.fullName}
                  </p>
                  <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                    {pendingOnboarding.profile?.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={completingRole}
                onClick={() => setPendingOnboarding(null)}
                aria-label="Cancel Google signup"
                className="cursor-pointer rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8F9FC] dark:hover:bg-slate-800"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="mt-5">
              <h2 className="font-display text-xl font-bold text-[#172033] dark:text-white">
                How would you like to join?
              </h2>
              <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                Your Gmail will be saved so future logins restore your full history. You can edit
                your profile and skills anytime after.
              </p>
            </div>

            <div className="mt-4 space-y-2.5">
              {USER_MODES.map((m) => {
                const active = selectedMode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setSelectedMode(m.value)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-[#4338CA] bg-[#EEF2FF] dark:border-indigo-500 dark:bg-indigo-950/60'
                        : 'border-[#E5E7EB] bg-white hover:border-[#4338CA]/50 dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          active
                            ? 'text-[#4338CA] dark:text-indigo-200'
                            : 'text-[#172033] dark:text-white'
                        }`}
                      >
                        {m.label}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">{m.description}</p>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        active
                          ? 'border-[#4338CA] bg-[#4338CA] text-white'
                          : 'border-[#CBD5E1] dark:border-slate-700'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={completingRole}
                onClick={() => setPendingOnboarding(null)}
              >
                Cancel
              </Button>
              <Button loading={completingRole} onClick={handleConfirmRole}>
                Create account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
