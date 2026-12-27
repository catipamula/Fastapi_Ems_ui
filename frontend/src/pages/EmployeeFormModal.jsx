import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { employeeService } from '../services/employeeService';
import { EMPLOYMENT_STATUSES, GENDERS } from '../utils/constants';
import { extractErrorMessage } from '../utils/format';

export default function EmployeeFormModal({ open, onClose, employee, departments = [], onSaved, selfMode = false }) {
  const isEditing = Boolean(employee);
  const { showToast } = useToast();
  const [apiError, setApiError] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      full_name: '',
      email: '',
      phone: '',
      gender: 'Female',
      date_of_birth: '',
      address: '',
      department_id: '',
      designation: '',
      joining_date: new Date().toISOString().slice(0, 10),
      salary: '',
      employment_status: 'Active',
      profile_picture: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setApiError('');
    setAvatarFile(null);
    setAvatarPreview(null);
    if (employee) {
      reset({
        full_name: employee.full_name || '',
        email: employee.email || '',
        phone: employee.phone || '',
        gender: employee.gender || 'Female',
        date_of_birth: employee.date_of_birth || '',
        address: employee.address || '',
        department_id: employee.department_id ? String(employee.department_id) : '',
        designation: employee.designation || '',
        joining_date: employee.joining_date || new Date().toISOString().slice(0, 10),
        salary: employee.salary ?? '',
        employment_status: employee.employment_status || 'Active',
        profile_picture: employee.profile_picture || '',
      });
    } else {
      reset({
        full_name: '',
        email: '',
        phone: '',
        gender: 'Female',
        date_of_birth: '',
        address: '',
        department_id: departments[0]?.id ? String(departments[0].id) : '',
        designation: '',
        joining_date: new Date().toISOString().slice(0, 10),
        salary: '',
        employment_status: 'Active',
        profile_picture: '',
      });
    }
  }, [open, employee, departments, reset]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setApiError('Profile picture must be smaller than 2 MB.');
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setApiError('');
  };

  const onSubmit = async (values) => {
    setApiError('');
    try {
      let saved;
      if (selfMode) {
        saved = await employeeService.updateMe({
          phone: values.phone,
          address: values.address || null,
          profile_picture: values.profile_picture || null,
        });
      } else {
        const payload = {
          full_name: values.full_name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          gender: values.gender,
          date_of_birth: values.date_of_birth || null,
          address: values.address?.trim() || null,
          department_id: values.department_id ? Number(values.department_id) : null,
          designation: values.designation.trim(),
          joining_date: values.joining_date,
          salary: Number(values.salary),
          employment_status: values.employment_status,
          profile_picture: values.profile_picture?.trim() || null,
        };
        saved = isEditing
          ? await employeeService.update(employee.id, payload)
          : await employeeService.create(payload);
      }

      if (avatarFile && saved?.id) {
        saved = await employeeService.uploadAvatar(saved.id, avatarFile);
      }

      showToast(isEditing ? 'Employee profile updated successfully.' : `Employee ${saved.employee_code} added successfully.`);
      onSaved?.(saved);
      onClose?.();
    } catch (error) {
      setApiError(extractErrorMessage(error, 'Failed to save employee record.'));
    }
  };

  const currentName = watch('full_name') || employee?.full_name || 'Employee';
  const currentPic = avatarPreview || watch('profile_picture') || employee?.profile_picture;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={selfMode ? 'Update Personal Details' : isEditing ? `Edit Employee · ${employee.employee_code}` : 'Add New Employee'}
      subtitle={
        selfMode
          ? 'You may update your phone number, home address, and profile photo.'
          : isEditing
          ? 'Changes are saved directly to the organization database.'
          : 'Employee ID is generated automatically upon creation.'
      }
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {apiError && (
          <div className="p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy font-medium">
            {apiError}
          </div>
        )}

        {/* Avatar upload strip */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-card bg-ivory-soft border border-line">
          <Avatar name={currentName} src={currentPic} size="lg" />
          <div className="flex-1 min-w-0 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Profile Picture</p>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="pf-btn-secondary py-1.5 px-3 text-xs cursor-pointer">
                <span className="material-icons-outlined text-[16px]">upload</span>
                Upload Photo
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleFileChange} className="hidden" />
              </label>
              <span className="text-[11px] text-ink-muted">JPEG, PNG, WebP or GIF · Max 2 MB</span>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {!selfMode && (
            <>
              <div>
                <label className="pf-label">Full Name *</label>
                <input
                  type="text"
                  className="pf-input"
                  placeholder="Aarav Mehta"
                  {...register('full_name', { required: 'Full name is required', minLength: { value: 2, message: 'Min 2 characters' } })}
                />
                {errors.full_name && <p className="text-xs text-burgundy mt-1">{errors.full_name.message}</p>}
              </div>

              <div>
                <label className="pf-label">Work Email *</label>
                <input
                  type="email"
                  className="pf-input"
                  placeholder="name@peopleflow.io"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' },
                  })}
                />
                {errors.email && <p className="text-xs text-burgundy mt-1">{errors.email.message}</p>}
              </div>
            </>
          )}

          <div>
            <label className="pf-label">Phone Number *</label>
            <input
              type="text"
              className="pf-input"
              placeholder="+1 (415) 555-0199"
              {...register('phone', { required: 'Phone number is required' })}
            />
            {errors.phone && <p className="text-xs text-burgundy mt-1">{errors.phone.message}</p>}
          </div>

          {!selfMode && (
            <>
              <div>
                <label className="pf-label">Gender *</label>
                <select className="pf-input" {...register('gender', { required: true })}>
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="pf-label">Date of Birth</label>
                <input type="date" className="pf-input" {...register('date_of_birth')} />
              </div>

              <div>
                <label className="pf-label">Department</label>
                <select className="pf-input" {...register('department_id')}>
                  <option value="">— Unassigned —</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="pf-label">Designation *</label>
                <input
                  type="text"
                  className="pf-input"
                  placeholder="Senior Software Engineer"
                  {...register('designation', { required: 'Designation is required' })}
                />
                {errors.designation && <p className="text-xs text-burgundy mt-1">{errors.designation.message}</p>}
              </div>

              <div>
                <label className="pf-label">Joining Date *</label>
                <input type="date" className="pf-input" {...register('joining_date', { required: 'Joining date is required' })} />
                {errors.joining_date && <p className="text-xs text-burgundy mt-1">{errors.joining_date.message}</p>}
              </div>

              <div>
                <label className="pf-label">Annual Salary (USD) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="pf-input"
                  placeholder="95000"
                  {...register('salary', {
                    required: 'Salary is required',
                    min: { value: 0, message: 'Salary must be positive' },
                  })}
                />
                {errors.salary && <p className="text-xs text-burgundy mt-1">{errors.salary.message}</p>}
              </div>

              <div>
                <label className="pf-label">Employment Status *</label>
                <select className="pf-input" {...register('employment_status', { required: true })}>
                  {EMPLOYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className={selfMode ? 'sm:col-span-2' : 'sm:col-span-2'}>
            <label className="pf-label">Address</label>
            <textarea
              rows={2}
              className="pf-input resize-none"
              placeholder="Street, City, State, ZIP"
              {...register('address')}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-line">
          <button type="button" onClick={onClose} className="pf-btn-secondary" disabled={isSubmitting}>
            Cancel
          </button>
          <button type="submit" className="pf-btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Employee'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
