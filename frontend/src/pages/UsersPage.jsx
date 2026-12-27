import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Avatar from '../components/Avatar';
import { RoleBadge } from '../components/Badge';
import { ErrorBanner, LoadingSpinner } from '../components/Feedback';
import Modal, { ConfirmDialog } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { userService } from '../services/dashboardService';
import { ROLES } from '../utils/constants';
import { extractErrorMessage, formatRelativeTime } from '../utils/format';

function UserFormModal({ open, onClose, userItem, onSaved }) {
  const isEditing = Boolean(userItem);
  const { showToast } = useToast();
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { full_name: '', email: '', role: 'hr_manager', password: '', is_active: true } });

  useEffect(() => {
    if (!open) return;
    setApiError('');
    if (userItem) {
      reset({
        full_name: userItem.full_name,
        email: userItem.email,
        role: userItem.role,
        password: '',
        is_active: userItem.is_active,
      });
    } else {
      reset({ full_name: '', email: '', role: 'hr_manager', password: '', is_active: true });
    }
  }, [open, userItem, reset]);

  const onSubmit = async (values) => {
    setApiError('');
    try {
      if (isEditing) {
        const payload = {
          full_name: values.full_name,
          email: values.email,
          role: values.role,
          is_active: values.is_active,
        };
        if (values.password) payload.password = values.password;
        await userService.update(userItem.id, payload);
        showToast('User account updated.');
      } else {
        await userService.create({
          full_name: values.full_name,
          email: values.email,
          role: values.role,
          password: values.password,
        });
        showToast('User account created.');
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      setApiError(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit User Account' : 'Create User Account'}
      subtitle="Manage authentication credentials and system role permissions."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {apiError && (
          <div className="p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy font-medium">
            {apiError}
          </div>
        )}
        <div>
          <label className="pf-label">Full Name *</label>
          <input type="text" className="pf-input" {...register('full_name', { required: 'Required' })} />
          {errors.full_name && <p className="text-xs text-burgundy mt-1">{errors.full_name.message}</p>}
        </div>
        <div>
          <label className="pf-label">Email *</label>
          <input type="email" className="pf-input" {...register('email', { required: 'Required' })} />
          {errors.email && <p className="text-xs text-burgundy mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="pf-label">Role *</label>
          <select className="pf-input" {...register('role')}>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="pf-label">{isEditing ? 'New Password (optional)' : 'Password *'}</label>
          <input
            type="password"
            className="pf-input"
            placeholder={isEditing ? 'Leave blank to keep current password' : 'Min 8 chars, letters & numbers'}
            {...register('password', isEditing ? {} : { required: 'Password is required', minLength: { value: 8, message: 'Min 8 characters' } })}
          />
          {errors.password && <p className="text-xs text-burgundy mt-1">{errors.password.message}</p>}
        </div>
        {isEditing && (
          <label className="flex items-center gap-2 text-sm text-plum cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-plum" {...register('is_active')} />
            Account is active and permitted to sign in
          </label>
        )}
        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <button type="button" onClick={onClose} className="pf-btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="pf-btn-primary">
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create User'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setUsers(await userService.list());
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userService.remove(deleteTarget.id);
      showToast(`Deleted user ${deleteTarget.full_name}.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">Users & Roles</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Administrator console for managing user accounts and backend-enforced permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="pf-btn-primary"
        >
          <span className="material-icons text-[18px]">person_add</span>
          Add User
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="pf-card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading user accounts..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-ivory-soft text-[11px] uppercase tracking-wider text-ink-secondary border-b border-line">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">User</th>
                  <th className="px-4 py-3.5 font-semibold">Role</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-4 py-3.5 font-semibold">Last Sign In</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-ivory-soft/60 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.full_name} size="sm" />
                        <div>
                          <div className="font-semibold text-plum">
                            {u.full_name}{' '}
                            {u.id === currentUser?.id && (
                              <span className="text-[10px] font-semibold text-champagne-deep ml-1">(You)</span>
                            )}
                          </div>
                          <div className="text-xs text-ink-secondary">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><RoleBadge role={u.role} /></td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          u.is_active
                            ? 'bg-champagne-tint text-champagne-deep border-champagne-light'
                            : 'bg-burgundy-tint text-burgundy border-burgundy-border'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary">
                      {u.last_login_at ? formatRelativeTime(u.last_login_at) : 'Never'}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(u);
                            setModalOpen(true);
                          }}
                          className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary hover:bg-champagne-tint hover:text-champagne-deep"
                          title="Edit user"
                        >
                          <span className="material-icons-outlined text-[18px]">edit</span>
                        </button>
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary hover:bg-burgundy-tint hover:text-burgundy"
                            title="Delete user"
                          >
                            <span className="material-icons-outlined text-[18px]">delete_outline</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UserFormModal open={modalOpen} onClose={() => setModalOpen(false)} userItem={editing} onSaved={load} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete user account?"
        message={`Remove login access for ${deleteTarget?.full_name}? Their linked employee record (if any) will remain preserved.`}
        confirmLabel="Delete User"
        loading={deleting}
      />
    </div>
  );
}
