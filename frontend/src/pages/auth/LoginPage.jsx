import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';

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
      await login(values);
      toast.success('Signed in to SkillSwap!');
      navigate(from, { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Login failed');
      setError('root', { message: msg });
      toast.error(msg);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <SkillSwapLogo size="lg" showWordmark={false} className="mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
            Welcome back to SkillSwap
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Learn together. Grow together. Sign in to continue your mentorships.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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

            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              required
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" loading={isSubmitting} className="w-full">
              <LogIn className="h-4 w-4" />
              Sign in
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 text-xs text-[#64748B] dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="font-semibold text-[#172033] dark:text-slate-100">
              Testing with demo accounts?
            </p>
            <p className="mt-1">
              Seeded learner (<code className="font-mono text-[#4338CA] dark:text-indigo-300">learner@skillswap.demo</code>), mentor (
              <code className="font-mono text-[#4338CA] dark:text-indigo-300">mentor@skillswap.demo</code>), and admin (
              <code className="font-mono text-[#4338CA] dark:text-indigo-300">admin@skillswap.demo</code>) credentials are in the README.
            </p>
          </div>
        </Card>

        <p className="text-center text-sm text-[#64748B] dark:text-slate-400">
          New to SkillSwap?{' '}
          <Link to="/signup" className="font-semibold text-[#4338CA] hover:underline dark:text-indigo-400">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};
