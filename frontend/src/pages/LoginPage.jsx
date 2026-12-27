import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AuthLayout from '../layouts/AuthLayout';
import { extractErrorMessage } from '../utils/format';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@peopleflow.io', pass: 'Admin@1234' },
  { label: 'HR Manager', email: 'hr@peopleflow.io', pass: 'HrFlow@1234' },
  { label: 'Employee', email: 'employee@peopleflow.io', pass: 'EmpFlow@1234' },
];

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '', remember_me: true },
  });

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const user = await login(values);
      showToast(`Welcome back, ${user.full_name.split(' ')[0]}!`);
      const fallback = user.role === 'employee' ? '/my-profile' : '/dashboard';
      const destination = location.state?.from?.pathname || fallback;
      navigate(destination, { replace: true });
    } catch (error) {
      setApiError(extractErrorMessage(error, 'Invalid email or password.'));
    }
  };

  const fillDemo = (acc) => {
    setValue('email', acc.email, { shouldValidate: true });
    setValue('password', acc.pass, { shouldValidate: true });
    setApiError('');
  };

  return (
    <AuthLayout
      title="Sign in to PeopleFlow"
      subtitle="Enter your workspace credentials to continue."
      footer={
        <>
          New to PeopleFlow?{' '}
          <Link to="/register" className="font-semibold text-plum hover:text-champagne-deep underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {apiError && (
          <div className="flex items-start gap-2.5 p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy font-medium">
            <span className="material-icons text-[16px] shrink-0 mt-0.5">error_outline</span>
            <span>{apiError}</span>
          </div>
        )}

        <div>
          <label htmlFor="email" className="pf-label">Email Address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="pf-input"
            placeholder="name@peopleflow.io"
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
            })}
          />
          {errors.email && <p className="text-xs text-burgundy mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="pf-label mb-0">Password</label>
            <Link to="/forgot-password" className="text-xs font-medium text-champagne-deep hover:text-plum transition-colors">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pf-input pr-11"
              placeholder="Enter your password"
              {...register('password', { required: 'Password is required' })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-plum"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              <span className="material-icons-outlined text-[20px]">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
          {errors.password && <p className="text-xs text-burgundy mt-1">{errors.password.message}</p>}
        </div>

        <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-line text-plum focus:ring-champagne accent-plum"
            {...register('remember_me')}
          />
          Remember me for 7 days
        </label>

        <button type="submit" disabled={isSubmitting} className="pf-btn-primary w-full py-2.5">
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      {/* Quick Demo Account Selector */}
      <div className="mt-6 pt-5 border-t border-line">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary mb-2.5">
          Quick Demo Credentials
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.label}
              type="button"
              onClick={() => fillDemo(acc)}
              className="px-2 py-2 rounded-[9px] border border-line bg-ivory-soft hover:bg-champagne-tint hover:border-champagne-light text-xs font-medium text-plum transition-colors"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
