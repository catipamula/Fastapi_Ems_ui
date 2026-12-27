import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PasswordStrength from '../components/PasswordStrength';
import { useToast } from '../context/ToastContext';
import AuthLayout from '../layouts/AuthLayout';
import { authService } from '../services/authService';
import { extractErrorMessage } from '../utils/format';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const { showToast } = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      token: searchParams.get('token') || '',
      new_password: '',
      confirm_password: '',
    },
  });

  const newPassword = watch('new_password');

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const data = await authService.resetPassword(values);
      showToast(data.message || 'Password reset successfully!');
      navigate('/login', { replace: true });
    } catch (error) {
      setApiError(extractErrorMessage(error, 'Invalid or expired token.'));
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Verify your reset token and choose a strong password."
      footer={
        <Link to="/login" className="font-semibold text-plum hover:text-champagne-deep underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {apiError && (
          <div className="p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy font-medium">
            {apiError}
          </div>
        )}

        <div>
          <label htmlFor="token" className="pf-label">Reset Token</label>
          <input
            id="token"
            type="text"
            className="pf-input font-mono text-xs"
            placeholder="Paste your secure reset token"
            {...register('token', {
              required: 'Reset token is required',
              minLength: { value: 10, message: 'Token appears too short' },
            })}
          />
          {errors.token && <p className="text-xs text-burgundy mt-1">{errors.token.message}</p>}
        </div>

        <div>
          <label htmlFor="new_password" className="pf-label">New Password</label>
          <div className="relative">
            <input
              id="new_password"
              type={showPassword ? 'text' : 'password'}
              className="pf-input pr-11"
              placeholder="Create a new password"
              {...register('new_password', {
                required: 'New password is required',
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
              aria-label="Toggle password visibility"
            >
              <span className="material-icons-outlined text-[20px]">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
          <PasswordStrength password={newPassword} />
          {errors.new_password && <p className="text-xs text-burgundy mt-1">{errors.new_password.message}</p>}
        </div>

        <div>
          <label htmlFor="confirm_password" className="pf-label">Confirm Password</label>
          <input
            id="confirm_password"
            type={showPassword ? 'text' : 'password'}
            className="pf-input"
            placeholder="Confirm new password"
            {...register('confirm_password', {
              required: 'Please confirm your password',
              validate: (v) => v === newPassword || 'Passwords do not match',
            })}
          />
          {errors.confirm_password && <p className="text-xs text-burgundy mt-1">{errors.confirm_password.message}</p>}
        </div>

        <button type="submit" disabled={isSubmitting} className="pf-btn-primary w-full py-2.5">
          {isSubmitting ? 'Updating password...' : 'Reset Password'}
        </button>
      </form>
    </AuthLayout>
  );
}
