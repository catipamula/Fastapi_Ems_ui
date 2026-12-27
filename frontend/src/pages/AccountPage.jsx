import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { RoleBadge } from '../components/Badge';
import PasswordStrength from '../components/PasswordStrength';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { extractErrorMessage, formatDate } from '../utils/format';

export default function AccountPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [profileErr, setProfileErr] = useState('');
  const [pwErr, setPwErr] = useState('');

  const profileForm = useForm({
    defaultValues: { full_name: user?.full_name || '', email: user?.email || '' },
  });

  const pwForm = useForm({
    defaultValues: { current_password: '', new_password: '', confirm_password: '' },
  });

  const newPw = pwForm.watch('new_password');

  const onProfileSubmit = async (values) => {
    setProfileErr('');
    try {
      await authService.updateMe(values);
      await refreshUser();
      showToast('Account profile updated.');
    } catch (err) {
      setProfileErr(extractErrorMessage(err));
    }
  };

  const onPasswordSubmit = async (values) => {
    setPwErr('');
    try {
      await authService.changePassword(values);
      pwForm.reset();
      showToast('Password updated successfully.');
    } catch (err) {
      setPwErr(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">Account Settings</h1>
        <p className="text-sm text-ink-secondary mt-1">Manage your login details, role summary, and security credentials.</p>
      </div>

      {/* Overview strip */}
      <div className="pf-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user?.full_name} size="lg" />
          <div>
            <h2 className="font-heading text-lg font-bold text-plum">{user?.full_name}</h2>
            <p className="text-xs text-ink-secondary">{user?.email}</p>
            <div className="flex items-center gap-2 mt-2">
              <RoleBadge role={user?.role} />
              <span className="text-[11px] text-ink-muted">Joined {formatDate(user?.created_at)}</span>
            </div>
          </div>
        </div>
        {user?.employee_id && (
          <Link to={`/employees/${user.employee_id}`} className="pf-btn-secondary">
            <span className="material-icons-outlined text-[18px]">badge</span>
            View Employee Record
          </Link>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="pf-card p-6">
          <h3 className="font-heading text-base font-bold text-plum mb-4">Profile Details</h3>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
            {profileErr && <div className="p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy">{profileErr}</div>}
            <div>
              <label className="pf-label">Full Name</label>
              <input type="text" className="pf-input" {...profileForm.register('full_name', { required: 'Required', minLength: { value: 2, message: 'Min 2 chars' } })} />
              {profileForm.formState.errors.full_name && <p className="text-xs text-burgundy mt-1">{profileForm.formState.errors.full_name.message}</p>}
            </div>
            <div>
              <label className="pf-label">Email Address</label>
              <input type="email" className="pf-input" {...profileForm.register('email', { required: 'Required' })} />
              {profileForm.formState.errors.email && <p className="text-xs text-burgundy mt-1">{profileForm.formState.errors.email.message}</p>}
            </div>
            <button type="submit" disabled={profileForm.formState.isSubmitting} className="pf-btn-primary">
              {profileForm.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="pf-card p-6">
          <h3 className="font-heading text-base font-bold text-plum mb-4">Change Password</h3>
          <form onSubmit={pwForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
            {pwErr && <div className="p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy">{pwErr}</div>}
            <div>
              <label className="pf-label">Current Password</label>
              <input type="password" className="pf-input" {...pwForm.register('current_password', { required: 'Required' })} />
            </div>
            <div>
              <label className="pf-label">New Password</label>
              <input
                type="password"
                className="pf-input"
                {...pwForm.register('new_password', {
                  required: 'Required',
                  minLength: { value: 8, message: 'Min 8 characters' },
                  validate: {
                    letter: (v) => /[A-Za-z]/.test(v) || 'Include a letter',
                    number: (v) => /\d/.test(v) || 'Include a number',
                  },
                })}
              />
              <PasswordStrength password={newPw} />
              {pwForm.formState.errors.new_password && <p className="text-xs text-burgundy mt-1">{pwForm.formState.errors.new_password.message}</p>}
            </div>
            <div>
              <label className="pf-label">Confirm New Password</label>
              <input
                type="password"
                className="pf-input"
                {...pwForm.register('confirm_password', {
                  required: 'Required',
                  validate: (v) => v === newPw || 'Passwords do not match',
                })}
              />
              {pwForm.formState.errors.confirm_password && <p className="text-xs text-burgundy mt-1">{pwForm.formState.errors.confirm_password.message}</p>}
            </div>
            <button type="submit" disabled={pwForm.formState.isSubmitting} className="pf-btn-primary">
              {pwForm.formState.isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
