import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import PasswordStrength from '../components/PasswordStrength';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AuthLayout from '../layouts/AuthLayout';
import { extractErrorMessage } from '../utils/format';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const { register: signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { full_name: '', email: '', password: '', confirm_password: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const user = await signup({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
      });
      showToast('Account created successfully. Welcome to PeopleFlow!');
      navigate(user.role === 'employee' ? '/my-profile' : '/dashboard', { replace: true });
    } catch (error) {
      setApiError(extractErrorMessage(error, 'Could not create your account.'));
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join your organization’s PeopleFlow workspace."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-plum hover:text-champagne-deep underline underline-offset-4">
            Sign in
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
          <label htmlFor="full_name" className="pf-label">Full Name</label>
          <input
            id="full_name"
            type="text"
            className="pf-input"
            placeholder="Elena Rostova"
            {...register('full_name', {
              required: 'Full name is required',
              minLength: { value: 2, message: 'At least 2 characters required' },
            })}
          />
          {errors.full_name && <p className="text-xs text-burgundy mt-1">{errors.full_name.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className="pf-label">Work Email</label>
          <input
            id="email"
            type="email"
            className="pf-input"
            placeholder="elena@company.com"
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
            })}
          />
          {errors.email && <p className="text-xs text-burgundy mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="password" className="pf-label">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className="pf-input pr-11"
              placeholder="Create a strong password"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'Must be at least 8 characters' },
                validate: {
                  hasLetter: (v) => /[A-Za-z]/.test(v) || 'Include at least one letter',
                  hasNumber: (v) => /\d/.test(v) || 'Include at least one number',
                },
              })}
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
          <PasswordStrength password={passwordValue} />
          {errors.password && <p className="text-xs text-burgundy mt-1">{errors.password.message}</p>}
        </div>

        <div>
          <label htmlFor="confirm_password" className="pf-label">Confirm Password</label>
          <input
            id="confirm_password"
            type={showPassword ? 'text' : 'password'}
            className="pf-input"
            placeholder="Re-enter your password"
            {...register('confirm_password', {
              required: 'Please confirm your password',
              validate: (v) => v === passwordValue || 'Passwords do not match',
            })}
          />
          {errors.confirm_password && <p className="text-xs text-burgundy mt-1">{errors.confirm_password.message}</p>}
        </div>

        <button type="submit" disabled={isSubmitting} className="pf-btn-primary w-full py-2.5">
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>
    </AuthLayout>
  );
}
