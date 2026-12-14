import { useState } from 'react';
import { isAxiosError } from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Lock, MapPin } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { getRoleDashboardPath, isSafeRedirect } from '@/lib/utils';
import { AlertBanner, Button, Input } from '@/components/ui';

const loginSchema = z.object({
  email: z.string().email('Enter a valid hospital email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      const user = await login(values);
      const rawRedirect = searchParams.get('redirect');
      const target = isSafeRedirect(rawRedirect)
        ? rawRedirect
        : getRoleDashboardPath(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      let message = 'Unable to sign in. Please verify your credentials.';
      if (isAxiosError<{ error?: { message?: string } }>(err)) {
        message =
          err.response?.data?.error?.message ||
          (err.code === 'ERR_NETWORK'
            ? 'Cannot reach the WardRoute server. Ensure the backend is running on port 8000.'
            : message);
      } else if (err instanceof Error) {
        message = err.message;
      }
      setSubmitError(message);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-teal/20 bg-brand-teal-light/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-pine">
          <Lock className="h-3 w-3" aria-hidden="true" />
          Secure staff access
        </span>
        <h1 className="mt-4 text-[30px] font-extrabold leading-tight tracking-[-0.04em] text-brand-ink">
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Sign in to report facility issues, verify closures, and keep hospital
          routes accurate. Patients and visitors never need an account.
        </p>
      </div>

      {submitError && (
        <AlertBanner variant="danger" title="Could not sign you in">
          {submitError}
        </AlertBanner>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Hospital email"
          type="email"
          autoComplete="email"
          placeholder="name@wardroute.org"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register('password')}
        />

        <Button
          type="submit"
          className="w-full"
          size="lg"
          isLoading={isSubmitting}
        >
          Sign in
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />
        or
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <Link
        to="/map"
        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-surface-muted/60 p-4 transition-colors hover:border-brand-teal/40 hover:bg-white"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-teal-light text-brand-pine">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-[13px] font-bold text-brand-ink">
              Continue as a visitor
            </span>
            <span className="block text-xs text-slate-500">
              Browse maps and directions — no login needed.
            </span>
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
      </Link>

    </div>
  );
}
