import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/Feedback';
import Modal, { ConfirmDialog } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { departmentService } from '../services/departmentService';
import { employeeService } from '../services/employeeService';
import { extractErrorMessage } from '../utils/format';

function DepartmentFormModal({ open, onClose, department, onSaved }) {
  const isEditing = Boolean(department);
  const { showToast } = useToast();
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: '', code: '', location: '', description: '' } });

  useEffect(() => {
    if (!open) return;
    setApiError('');
    if (department) {
      reset({
        name: department.name || '',
        code: department.code || '',
        location: department.location || '',
        description: department.description || '',
      });
    } else {
      reset({ name: '', code: '', location: '', description: '' });
    }
  }, [open, department, reset]);

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const saved = isEditing
        ? await departmentService.update(department.id, values)
        : await departmentService.create(values);
      showToast(isEditing ? `Updated ${saved.name}.` : `Created department ${saved.name}.`);
      onSaved?.();
      onClose?.();
    } catch (err) {
      setApiError(extractErrorMessage(err, 'Failed to save department.'));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit Department · ${department.code}` : 'Create New Department'}
      subtitle="Codes are automatically formatted in uppercase."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {apiError && (
          <div className="p-3 rounded-[10px] bg-burgundy-tint border border-burgundy-border text-xs text-burgundy font-medium">
            {apiError}
          </div>
        )}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="pf-label">Department Name *</label>
            <input
              type="text"
              className="pf-input"
              placeholder="Customer Success"
              {...register('name', { required: 'Department name is required', minLength: { value: 2, message: 'Min 2 chars' } })}
            />
            {errors.name && <p className="text-xs text-burgundy mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="pf-label">Code *</label>
            <input
              type="text"
              className="pf-input uppercase"
              placeholder="CSX"
              {...register('code', { required: 'Code is required', minLength: { value: 2, message: 'Min 2' }, maxLength: { value: 12, message: 'Max 12' } })}
            />
            {errors.code && <p className="text-xs text-burgundy mt-1">{errors.code.message}</p>}
          </div>
        </div>
        <div>
          <label className="pf-label">Location</label>
          <input type="text" className="pf-input" placeholder="Tower A · Floor 5" {...register('location')} />
        </div>
        <div>
          <label className="pf-label">Description</label>
          <textarea rows={3} className="pf-input resize-none" placeholder="Responsibilities and focus of this department..." {...register('description')} />
        </div>
        <div className="flex justify-end gap-2.5 pt-3 border-t border-line">
          <button type="button" onClick={onClose} className="pf-btn-secondary" disabled={isSubmitting}>Cancel</button>
          <button type="submit" className="pf-btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Department'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AssignModal({ open, onClose, department, onSaved }) {
  const { showToast } = useToast();
  const [employees, setEmployees] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !department) return;
    setSelected([]);
    setLoading(true);
    employeeService
      .list({ page_size: 100, sort_by: 'full_name', sort_order: 'asc' })
      .then((res) => setEmployees(res.items.filter((e) => e.department_id !== department.id)))
      .catch(() => setEmployees([]))
      .finally(() => setLoading(false));
  }, [open, department]);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAssign = async () => {
    if (!selected.length) return;
    setSaving(true);
    try {
      await departmentService.assignEmployees(department.id, selected);
      showToast(`Assigned ${selected.length} employee(s) to ${department.name}.`);
      onSaved?.();
      onClose?.();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to assign employees.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={department ? `Assign Employees to ${department.name}` : 'Assign Employees'}
      subtitle="Select employees from other teams to transfer into this department."
      maxWidth="max-w-lg"
    >
      {loading ? (
        <LoadingSpinner label="Loading employees..." />
      ) : employees.length === 0 ? (
        <EmptyState icon="groups" title="All employees assigned" description="Every employee is already in this department." />
      ) : (
        <div className="space-y-4">
          <div className="max-h-72 overflow-y-auto divide-y divide-line border border-line rounded-[10px]">
            {employees.map((emp) => (
              <label key={emp.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-ivory-soft cursor-pointer">
                <input
                  type="checkbox"
                  checked={selected.includes(emp.id)}
                  onChange={() => toggle(emp.id)}
                  className="w-4 h-4 accent-plum rounded"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-plum truncate">{emp.full_name}</div>
                  <div className="text-xs text-ink-secondary truncate">
                    {emp.designation} · Currently: {emp.department?.name || 'Unassigned'}
                  </div>
                </div>
              </label>
            ))}
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-ink-secondary">{selected.length} selected</span>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="pf-btn-secondary">Cancel</button>
              <button type="button" onClick={handleAssign} disabled={!selected.length || saving} className="pf-btn-primary">
                {saving ? 'Assigning...' : 'Assign Selected'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function DepartmentsPage() {
  const { isHR } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'new' && isHR) {
      setEditing(null);
      setFormOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, isHR]);

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await departmentService.list();
      setDepartments(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load departments.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await departmentService.remove(deleteTarget.id);
      showToast(`Deleted department ${deleteTarget.name}.`);
      setDeleteTarget(null);
      loadDepartments();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Cannot delete department.'), 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const totalStaff = departments.reduce((sum, d) => sum + (d.employee_count || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">Departments</h1>
          <p className="text-sm text-ink-secondary mt-1">
            {departments.length} organizational units managing {totalStaff} assigned employees.
          </p>
        </div>
        {isHR && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="pf-btn-primary"
          >
            <span className="material-icons-outlined text-[18px]">add_business</span>
            Add Department
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={loadDepartments} />}

      {loading ? (
        <LoadingSpinner label="Loading departments..." />
      ) : departments.length === 0 ? (
        <div className="pf-card p-8">
          <EmptyState
            icon="apartment"
            title="No departments yet"
            description="Create your first department to start organizing employees."
            action={
              isHR && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                  className="pf-btn-primary"
                >
                  Create Department
                </button>
              )
            }
          />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept) => (
            <div key={dept.id} className="pf-card p-6 flex flex-col justify-between gap-5 hover:shadow-elevated transition-all duration-200">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="px-2.5 py-1 rounded-[8px] bg-plum text-champagne-light font-mono text-xs font-bold tracking-wider">
                    {dept.code}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-champagne-tint border border-champagne-light text-xs font-semibold text-champagne-deep">
                    <span className="material-icons-outlined text-[14px]">groups</span>
                    {dept.employee_count} {dept.employee_count === 1 ? 'member' : 'members'}
                  </span>
                </div>

                <div>
                  <h3 className="font-heading text-lg font-bold text-plum">{dept.name}</h3>
                  {dept.location && (
                    <p className="text-xs text-ink-secondary flex items-center gap-1 mt-1">
                      <span className="material-icons-outlined text-[14px] text-champagne">location_on</span>
                      {dept.location}
                    </p>
                  )}
                </div>

                <p className="text-sm text-ink-secondary leading-relaxed line-clamp-3">
                  {dept.description || 'No description provided for this department.'}
                </p>
              </div>

              {isHR && (
                <div className="flex items-center justify-between gap-2 pt-4 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setAssignTarget(dept)}
                    className="text-xs font-semibold text-champagne-deep hover:text-plum inline-flex items-center gap-1 transition-colors"
                  >
                    <span className="material-icons-outlined text-[16px]">person_add</span>
                    Assign Staff
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(dept);
                        setFormOpen(true);
                      }}
                      className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary hover:bg-champagne-tint hover:text-champagne-deep transition-colors"
                      title="Edit department"
                    >
                      <span className="material-icons-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(dept)}
                      className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary hover:bg-burgundy-tint hover:text-burgundy transition-colors"
                      title={
                        dept.employee_count > 0
                          ? 'Reassign employees before deleting'
                          : 'Delete department'
                      }
                    >
                      <span className="material-icons-outlined text-[18px]">delete_outline</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <DepartmentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        department={editing}
        onSaved={loadDepartments}
      />

      <AssignModal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        department={assignTarget}
        onSaved={loadDepartments}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteTarget?.employee_count > 0 ? () => setDeleteTarget(null) : handleDelete}
        title={deleteTarget?.employee_count > 0 ? 'Reassignment Required' : 'Delete Department?'}
        message={
          deleteTarget?.employee_count > 0
            ? `'${deleteTarget.name}' currently has ${deleteTarget.employee_count} assigned employee(s). PeopleFlow prevents deleting active departments so records stay intact. Please reassign those employees first.`
            : `Are you sure you want to permanently delete '${deleteTarget?.name}'?`
        }
        confirmLabel={deleteTarget?.employee_count > 0 ? 'Understood' : 'Delete Department'}
        danger={!(deleteTarget?.employee_count > 0)}
        loading={deleting}
      />
    </div>
  );
}
