import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { authService } from '../services/authService';
import { extractErrorMessage } from '../utils/format';

export default function ForgotPasswordPage() {
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '' } });

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const data = await authService.forgotPassword(values.email);
      setResult(data);
    } catch (error) {
      setApiError(extractErrorMessage(error));
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your registered email and we will issue a secure reset token."
      footer={
        <Link to="/login" className="font-semibold text-plum hover:text-champagne-deep underline underline-offset-4">
          Return to sign in
        </Link>
      }
    >
      {result ? (
        <div className="space-y-4">
          <div className="p-4 rounded-[10px] bg-champagne-tint border border-champagne-light text-sm text-plum space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <span className="material-icons text-[18px] text-champagne-deep">mark_email_read</span>
              Reset request processed
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">{result.message}</p>
          </div>

          {result.reset_token && (
            <div className="p-3.5 rounded-[10px] bg-ivory-soft border border-line space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Development Reset Token
              </p>
              <code className="block text-[11px] bg-white border border-line rounded p-2 break-all text-plum">
                {result.reset_token}
              </code>
              <Link
                to={`/reset-password?token=${encodeURIComponent(result.reset_token)}`}
                className="pf-btn-primary w-full mt-2"
              >
                Continue to Reset Password
                <span className="material-icons text-[18px]">arrow_forward</span>
              </Link>
            </div>
          )}

          {!result.reset_token && (
            <Link to="/reset-password" className="pf-btn-secondary w-full">
              I already have a reset token
            </Link>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {apiError && (
            <div className="p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy font-medium">
              {apiError}
            </div>
          )}

          <div>
            <label htmlFor="email" className="pf-label">Registered Email</label>
            <input
              id="email"
              type="email"
              className="pf-input"
              placeholder="name@peopleflow.io"
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
              })}
            />
            {errors.email && <p className="text-xs text-burgundy mt-1">{errors.email.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="pf-btn-primary w-full py-2.5">
            {isSubmitting ? 'Requesting token...' : 'Request Password Reset'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
