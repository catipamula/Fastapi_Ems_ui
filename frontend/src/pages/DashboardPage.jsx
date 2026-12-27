import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Avatar from '../components/Avatar';
import { StatusBadge } from '../components/Badge';
import { EmptyState, ErrorBanner, LoadingSpinner, StatCard } from '../components/Feedback';
import { dashboardService } from '../services/dashboardService';
import { CHART_PALETTE, STATUS_STYLES } from '../utils/constants';
import { extractErrorMessage, formatCurrency, formatDate, formatRelativeTime } from '../utils/format';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-plum text-white px-3.5 py-2.5 rounded-[10px] shadow-elevated text-xs border border-plum-muted">
      {label && <div className="font-semibold text-champagne-light mb-1">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="text-ivory/80">{entry.name}:</span>
          <span className="font-bold">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [activities, setActivities] = useState(null);
  const [activeTab, setActiveTab] = useState('recent_employees');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, a, r] = await Promise.all([
        dashboardService.getStatistics(),
        dashboardService.getAnalytics(),
        dashboardService.getRecentActivities(),
      ]);
      setStats(s);
      setAnalytics(a);
      setActivities(r);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  if (loading) return <LoadingSpinner label="Loading workforce dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={fetchAll} />;

  const activeRate = stats?.total_employees
    ? `${((stats.active_employees / stats.total_employees) * 100).toFixed(0)}% of workforce`
    : 'No employees yet';

  const statusData = (analytics?.status_distribution || []).map((item) => ({
    ...item,
    color: STATUS_STYLES[item.name]?.chart || '#4C556B',
  }));

  const currentActivityList = activities?.[activeTab] || [];

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">Executive Dashboard</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Real-time overview of headcount, departmental health, and recent organizational changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/employees?action=new')}
            className="pf-btn-primary"
          >
            <span className="material-icons text-[18px]">person_add</span>
            Add Employee
          </button>
          <Link to="/employees" className="pf-btn-secondary">
            <span className="material-icons-outlined text-[18px]">groups</span>
            View Employees
          </Link>
          <button
            type="button"
            onClick={() => navigate('/departments?action=new')}
            className="pf-btn-secondary"
          >
            <span className="material-icons-outlined text-[18px]">add_business</span>
            Add Department
          </button>
          <Link to="/reports" className="pf-btn-accent">
            <span className="material-icons-outlined text-[18px]">analytics</span>
            View Reports
          </Link>
        </div>
      </div>

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          icon="groups"
          label="Total Employees"
          value={stats.total_employees}
          hint={`Avg salary ${formatCurrency(stats.average_salary)}`}
          accent="dark"
        />
        <StatCard
          icon="verified_user"
          label="Active Employees"
          value={stats.active_employees}
          hint={activeRate}
          accent="champagne"
        />
        <StatCard
          icon="person_off"
          label="Inactive Employees"
          value={stats.inactive_employees}
          hint={`${stats.on_leave_employees} currently on leave`}
          accent="ivory"
        />
        <StatCard
          icon="apartment"
          label="Total Departments"
          value={stats.total_departments}
          hint="Active organizational units"
          accent="plum"
        />
        <StatCard
          icon="trending_up"
          label="Recently Joined"
          value={stats.recently_joined}
          hint="Joined in last 30 days"
          accent="champagne"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Department distribution */}
        <div className="pf-card p-6 xl:col-span-7 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-heading text-base font-bold text-plum">Employees by Department</h2>
              <p className="text-xs text-ink-secondary mt-0.5">Distribution across active teams</p>
            </div>
            <Link to="/departments" className="text-xs font-semibold text-champagne-deep hover:text-plum">
              Manage →
            </Link>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.department_distribution} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EE" vertical={false} />
                <XAxis
                  dataKey="code"
                  tick={{ fill: '#5A6070', fontSize: 12, fontFamily: 'DM Sans' }}
                  axisLine={{ stroke: '#E5E7EE' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#5A6070', fontSize: 12, fontFamily: 'DM Sans' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F6F7FA' }} />
                <Bar dataKey="value" name="Employees" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {analytics.department_distribution.map((_, idx) => (
                    <Cell key={idx} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status distribution */}
        <div className="pf-card p-6 xl:col-span-5 min-w-0 flex flex-col">
          <div className="mb-4">
            <h2 className="font-heading text-base font-bold text-plum">Employment Status</h2>
            <p className="text-xs text-ink-secondary mt-0.5">Current workforce composition</p>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {statusData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-auto pt-3 border-t border-line">
            {statusData.map((s) => (
              <div key={s.name} className="flex items-center justify-between gap-2 text-xs px-2 py-1">
                <span className="flex items-center gap-2 text-ink-secondary truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="font-bold text-plum">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Monthly Registrations + Department Stats Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="pf-card p-6 xl:col-span-7 min-w-0">
          <div className="mb-5">
            <h2 className="font-heading text-base font-bold text-plum">Monthly Employee Registrations</h2>
            <p className="text-xs text-ink-secondary mt-0.5">Onboarding cadence over the past 12 months</p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthly_registrations} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="pfAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E05A3A" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#E05A3A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EE" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#5A6070', fontSize: 11, fontFamily: 'DM Sans' }}
                  axisLine={{ stroke: '#E5E7EE' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#5A6070', fontSize: 11, fontFamily: 'DM Sans' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Hires"
                  stroke="#E05A3A"
                  strokeWidth={2.5}
                  fill="url(#pfAreaFill)"
                  activeDot={{ r: 5, fill: '#12141A', stroke: '#E05A3A', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="pf-card p-6 xl:col-span-5 min-w-0 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-heading text-base font-bold text-plum">Recent Activities</h2>
            <span className="material-icons-outlined text-[18px] text-champagne">history</span>
          </div>
          <div className="flex gap-1 p-1 rounded-[10px] bg-ivory-warm mb-4">
            {[
              { id: 'recent_employees', label: 'Added' },
              { id: 'recent_updates', label: 'Updates' },
              { id: 'recent_departments', label: 'Depts' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-1.5 rounded-[8px] text-xs font-semibold transition-all ${
                  activeTab === tab.id ? 'bg-white text-plum shadow-soft' : 'text-ink-secondary hover:text-plum'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {currentActivityList.length === 0 ? (
            <EmptyState icon="history" title="No activity yet" description="Actions performed in the portal will appear here." />
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[220px] pr-1">
              {currentActivityList.map((item) => (
                <div key={item.id} className="flex items-start gap-3 pb-3 border-b border-line last:border-b-0 last:pb-0">
                  <span className="w-8 h-8 rounded-full bg-champagne-tint text-champagne-deep flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-icons-outlined text-[16px]">
                      {item.entity_type === 'department' ? 'apartment' : item.action === 'created' ? 'person_add' : 'edit_note'}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink leading-snug">{item.description}</p>
                    <p className="text-[11px] text-ink-muted mt-1">
                      {item.user_name ? `${item.user_name} · ` : ''}
                      {formatRelativeTime(item.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Department Stats + Recent Hires */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="pf-card overflow-hidden xl:col-span-7 min-w-0">
          <div className="px-6 py-4 border-b border-line flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-plum">Department-Wise Statistics</h2>
              <p className="text-xs text-ink-secondary">Active count and average compensation by team</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-ivory-soft text-[11px] uppercase tracking-wider text-ink-secondary border-b border-line">
                <tr>
                  <th className="px-6 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                  <th className="px-4 py-3 font-semibold text-right">Active</th>
                  <th className="px-4 py-3 font-semibold text-right">Other</th>
                  <th className="px-6 py-3 font-semibold text-right">Avg Salary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {analytics.department_stats.map((row) => (
                  <tr key={row.department_id ?? 'unassigned'} className="hover:bg-ivory-soft/60 transition-colors">
                    <td className="px-6 py-3">
                      <div className="font-medium text-plum">{row.name}</div>
                      <div className="text-[11px] text-ink-muted">{row.code}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-plum">{row.total}</td>
                    <td className="px-4 py-3 text-right text-champagne-deep font-medium">{row.active}</td>
                    <td className="px-4 py-3 text-right text-ink-secondary">{row.inactive}</td>
                    <td className="px-6 py-3 text-right font-medium text-plum">{formatCurrency(row.average_salary)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pf-card overflow-hidden xl:col-span-5 min-w-0">
          <div className="px-6 py-4 border-b border-line flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-plum">Recently Added Employees</h2>
              <p className="text-xs text-ink-secondary">Latest additions to the directory</p>
            </div>
            <Link to="/employees" className="text-xs font-semibold text-champagne-deep hover:text-plum">
              All →
            </Link>
          </div>
          <div className="divide-y divide-line">
            {stats.recent_hires.map((emp) => (
              <Link
                key={emp.id}
                to={`/employees/${emp.id}`}
                className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-ivory-soft/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={emp.full_name} src={emp.profile_picture} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-plum truncate">{emp.full_name}</div>
                    <div className="text-xs text-ink-secondary truncate">
                      {emp.designation} · {emp.department || 'Unassigned'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <StatusBadge status={emp.employment_status} />
                  <span className="text-[10px] text-ink-muted">{formatDate(emp.joining_date)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
