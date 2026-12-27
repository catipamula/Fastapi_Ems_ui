import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { StatusBadge } from '../components/Badge';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/Feedback';
import { ConfirmDialog } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { departmentService } from '../services/departmentService';
import { employeeService } from '../services/employeeService';
import { extractErrorMessage, formatCurrency, formatDate } from '../utils/format';
import EmployeeFormModal from './EmployeeFormModal';

function DetailItem({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3 p-3.5 rounded-[10px] bg-ivory-soft border border-line">
      <span className="w-9 h-9 rounded-[9px] bg-white border border-line flex items-center justify-center text-champagne-dark shrink-0">
        <span className="material-icons-outlined text-[18px]">{icon}</span>
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">{label}</div>
        <div className="text-sm font-medium text-plum mt-0.5 break-words">{value || '—'}</div>
      </div>
    </div>
  );
}

export default function EmployeeDetailPage({ selfView = false }) {
  const { id } = useParams();
  const { isHR } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [employee, setEmployee] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [emp, depts] = await Promise.all([
        selfView ? employeeService.getMe() : employeeService.getById(id),
        departmentService.list().catch(() => []),
      ]);
      setEmployee(emp);
      setDepartments(depts);
    } catch (err) {
      if (selfView && err?.response?.status === 404) {
        setEmployee(null);
      } else {
        setError(extractErrorMessage(err, 'Unable to load employee profile.'));
      }
    } finally {
      setLoading(false);
    }
  }, [id, selfView]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await employeeService.remove(employee.id);
      showToast(`Deleted ${employee.full_name} (${employee.employee_code}).`);
      navigate('/employees', { replace: true });
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not delete employee.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;
  if (error) return <ErrorBanner message={error} onRetry={loadData} />;

  if (!employee) {
    return (
      <div className="pf-card p-8">
        <EmptyState
          icon="badge"
          title="No Employee Record Linked"
          description="Your user account is active, but an HR manager has not linked it to an employee record with your email address yet."
          action={
            <Link to="/departments" className="pf-btn-secondary">
              Browse Departments
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!selfView && (
            <Link
              to="/employees"
              className="w-9 h-9 rounded-[10px] border border-line bg-white flex items-center justify-center text-plum hover:bg-ivory-soft"
              aria-label="Back to employees"
            >
              <span className="material-icons text-[20px]">arrow_back</span>
            </Link>
          )}
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">
              {selfView ? 'My Employee Profile' : 'Employee Profile'}
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5 font-mono">{employee.employee_code}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setEditOpen(true)} className="pf-btn-primary">
            <span className="material-icons-outlined text-[18px]">edit</span>
            {selfView || !isHR ? 'Edit Contact Info' : 'Edit Profile'}
          </button>
          {isHR && !selfView && (
            <button type="button" onClick={() => setDeleteOpen(true)} className="pf-btn-danger">
              <span className="material-icons-outlined text-[18px]">delete_outline</span>
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Hero Profile Banner */}
      <div className="pf-card overflow-hidden">
        <div className="h-24 sm:h-28 bg-gradient-to-r from-plum via-plum-muted to-plum relative">
          <div className="absolute right-6 bottom-0 w-40 h-40 rounded-full bg-champagne/15 translate-y-1/2 pointer-events-none" />
        </div>
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <Avatar
                name={employee.full_name}
                src={employee.profile_picture}
                size="xl"
                className="-mt-14 ring-4 ring-white shadow-card"
              />
              <div>
                <h2 className="font-heading text-2xl font-bold text-plum leading-tight">{employee.full_name}</h2>
                <p className="text-sm text-ink-secondary mt-0.5">
                  {employee.designation} ·{' '}
                  <span className="font-medium text-plum">{employee.department?.name || 'Unassigned'}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <StatusBadge status={employee.employment_status} />
            </div>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="pf-card p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <span className="material-icons-outlined text-[20px] text-champagne-dark">person_outline</span>
            <h3 className="font-heading text-base font-bold text-plum">Personal & Contact Details</h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <DetailItem icon="mail_outline" label="Email Address" value={employee.email} />
            <DetailItem icon="phone" label="Phone Number" value={employee.phone} />
            <DetailItem icon="wc" label="Gender" value={employee.gender} />
            <DetailItem icon="cake" label="Date of Birth" value={formatDate(employee.date_of_birth)} />
            <div className="sm:col-span-2">
              <DetailItem icon="home" label="Residential Address" value={employee.address || 'Not provided'} />
            </div>
          </div>
        </div>

        <div className="pf-card p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <span className="material-icons-outlined text-[20px] text-champagne-dark">work_outline</span>
            <h3 className="font-heading text-base font-bold text-plum">Professional Information</h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <DetailItem icon="badge" label="Employee ID" value={employee.employee_code} />
            <DetailItem
              icon="apartment"
              label="Department"
              value={employee.department ? `${employee.department.name} (${employee.department.code})` : 'Unassigned'}
            />
            <DetailItem icon="military_tech" label="Designation" value={employee.designation} />
            <DetailItem icon="calendar_today" label="Joining Date" value={formatDate(employee.joining_date)} />
            <DetailItem icon="payments" label="Annual Compensation" value={formatCurrency(employee.salary)} />
            <DetailItem icon="fact_check" label="Employment Status" value={employee.employment_status} />
          </div>
        </div>
      </div>

      <EmployeeFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        employee={employee}
        departments={departments}
        selfMode={selfView || !isHR}
        onSaved={(updated) => setEmployee(updated)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete employee record?"
        message={`Permanently delete ${employee.full_name} (${employee.employee_code})? This cannot be undone.`}
        confirmLabel="Delete Employee"
        loading={deleting}
      />
    </div>
  );
}
