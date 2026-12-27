import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { StatusBadge } from '../components/Badge';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/Feedback';
import { ConfirmDialog } from '../components/Modal';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { departmentService } from '../services/departmentService';
import { employeeService } from '../services/employeeService';
import { EMPLOYMENT_STATUSES } from '../utils/constants';
import { extractErrorMessage, formatDate } from '../utils/format';
import EmployeeFormModal from './EmployeeFormModal';

export default function EmployeesPage() {
  const { isHR } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: 8, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [departmentId, setDepartmentId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'new' && isHR) {
      setEditingEmployee(null);
      setModalOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, isHR]);

  const loadDepartments = useCallback(async () => {
    try {
      const data = await departmentService.list();
      setDepartments(data);
    } catch {
      // ignore non-critical dropdown fetch error
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await employeeService.list({
        search: debouncedSearch || undefined,
        department_id: departmentId ? Number(departmentId) : undefined,
        status: statusFilter || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
        page,
        page_size: 8,
      });
      setEmployees(data.items);
      setMeta({
        total: data.total,
        page: data.page,
        page_size: data.page_size,
        total_pages: data.total_pages,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load employees.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, departmentId, statusFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await employeeService.exportCsv({
        search: debouncedSearch || undefined,
        department_id: departmentId ? Number(departmentId) : undefined,
        status: statusFilter || undefined,
      });
      showToast('CSV export downloaded successfully.');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to export CSV.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await employeeService.remove(deleteTarget.id);
      showToast(`Deleted ${deleteTarget.full_name} (${deleteTarget.employee_code}).`);
      setDeleteTarget(null);
      loadEmployees();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete employee.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setDepartmentId('');
    setStatusFilter('');
    setSortBy('created_at');
    setSortOrder('desc');
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || departmentId || statusFilter);

  const SortHeader = ({ field, label }) => (
    <th className="px-4 py-3.5 font-semibold whitespace-nowrap">
      <button
        type="button"
        onClick={() => toggleSort(field)}
        className="inline-flex items-center gap-1 hover:text-plum transition-colors uppercase"
      >
        {label}
        <span className="material-icons text-[15px] text-champagne">
          {sortBy === field ? (sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
        </span>
      </button>
    </th>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">Employees</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Search, filter, manage, and export your organization’s complete workforce directory.
          </p>
        </div>
        {isHR && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={handleExport} disabled={exporting} className="pf-btn-secondary">
              <span className="material-icons-outlined text-[18px]">download</span>
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingEmployee(null);
                setModalOpen(true);
              }}
              className="pf-btn-primary"
            >
              <span className="material-icons text-[18px]">person_add</span>
              Add Employee
            </button>
          </div>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="pf-card p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 relative">
            <label className="pf-label">Search Directory</label>
            <div className="relative">
              <span className="material-icons-outlined text-[18px] text-ink-muted absolute left-3 top-1/2 -translate-y-1/2">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pf-input pl-9"
                placeholder="Search by name, EMP ID, or email..."
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="pf-label">Department</label>
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              className="pf-input"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="pf-label">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="pf-input"
            >
              <option value="">All Statuses</option>
              {EMPLOYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex gap-2">
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="pf-btn-secondary w-full">
                <span className="material-icons text-[16px]">close</span>
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadEmployees} />}

      {/* Data Table (Desktop/Tablet) + Cards (Mobile) */}
      <div className="pf-card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Fetching employee records..." />
        ) : employees.length === 0 ? (
          <EmptyState
            icon="person_search"
            title="No employees found"
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your search query and filters.'
                : 'Start building your directory by adding your first employee.'
            }
            action={
              hasActiveFilters ? (
                <button type="button" onClick={clearFilters} className="pf-btn-secondary">
                  Reset Filters
                </button>
              ) : (
                isHR && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEmployee(null);
                      setModalOpen(true);
                    }}
                    className="pf-btn-primary"
                  >
                    Add First Employee
                  </button>
                )
              )
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-ivory-soft text-[11px] uppercase tracking-wider text-ink-secondary border-b border-line">
                  <tr>
                    <SortHeader field="employee_code" label="Employee ID" />
                    <SortHeader field="full_name" label="Employee" />
                    <th className="px-4 py-3.5 font-semibold">Department</th>
                    <SortHeader field="designation" label="Designation" />
                    <SortHeader field="joining_date" label="Joining Date" />
                    <SortHeader field="employment_status" label="Status" />
                    <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-ivory-soft/60 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-plum-muted whitespace-nowrap">
                        {emp.employee_code}
                      </td>
                      <td className="px-4 py-3.5">
                        <Link to={`/employees/${emp.id}`} className="flex items-center gap-3 group min-w-0">
                          <Avatar name={emp.full_name} src={emp.profile_picture} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-plum group-hover:text-champagne-deep transition-colors truncate">
                              {emp.full_name}
                            </div>
                            <div className="text-xs text-ink-secondary truncate">{emp.email}</div>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-ink whitespace-nowrap">
                        {emp.department ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-ivory-soft border border-line text-xs font-medium text-plum">
                            {emp.department.name}
                          </span>
                        ) : (
                          <span className="text-xs text-ink-muted">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">{emp.designation}</td>
                      <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">{formatDate(emp.joining_date)}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={emp.employment_status} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/employees/${emp.id}`}
                            className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary hover:bg-ivory-warm hover:text-plum transition-colors"
                            title="View profile"
                          >
                            <span className="material-icons-outlined text-[18px]">visibility</span>
                          </Link>
                          {isHR && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingEmployee(emp);
                                  setModalOpen(true);
                                }}
                                className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary hover:bg-champagne-tint hover:text-champagne-deep transition-colors"
                                title="Edit employee"
                              >
                                <span className="material-icons-outlined text-[18px]">edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(emp)}
                                className="w-8 h-8 rounded-[8px] flex items-center justify-center text-ink-secondary hover:bg-burgundy-tint hover:text-burgundy transition-colors"
                                title="Delete employee"
                              >
                                <span className="material-icons-outlined text-[18px]">delete_outline</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-line">
              {employees.map((emp) => (
                <div key={emp.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/employees/${emp.id}`} className="flex items-center gap-3 min-w-0">
                      <Avatar name={emp.full_name} src={emp.profile_picture} size="md" />
                      <div className="min-w-0">
                        <div className="font-semibold text-plum truncate">{emp.full_name}</div>
                        <div className="text-xs text-ink-secondary truncate">{emp.designation}</div>
                        <div className="font-mono text-[11px] text-champagne-deep mt-0.5">{emp.employee_code}</div>
                      </div>
                    </Link>
                    <StatusBadge status={emp.employment_status} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-ink-secondary">
                    <div className="truncate">
                      <span className="text-ink-muted">Dept: </span>
                      <span className="text-plum font-medium">{emp.department?.name || 'Unassigned'}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-ink-muted">Joined: </span>
                      <span>{formatDate(emp.joining_date)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Link to={`/employees/${emp.id}`} className="pf-btn-secondary py-1.5 px-3 text-xs flex-1">
                      View Profile
                    </Link>
                    {isHR && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEmployee(emp);
                            setModalOpen(true);
                          }}
                          className="pf-btn-secondary py-1.5 px-3 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(emp)}
                          className="w-8 h-8 rounded-[8px] border border-burgundy-border bg-burgundy-tint text-burgundy flex items-center justify-center shrink-0"
                          aria-label="Delete employee"
                        >
                          <span className="material-icons-outlined text-[17px]">delete_outline</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-4">
              <Pagination
                page={meta.page}
                totalPages={meta.total_pages}
                total={meta.total}
                pageSize={meta.page_size}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>

      <EmployeeFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        employee={editingEmployee}
        departments={departments}
        onSaved={() => loadEmployees()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete employee record?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove ${deleteTarget.full_name} (${deleteTarget.employee_code})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Employee"
        loading={deleting}
      />
    </div>
  );
}
