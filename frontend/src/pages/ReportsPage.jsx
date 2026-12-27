import React, { useCallback, useEffect, useState } from 'react';
import {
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
import { ErrorBanner, LoadingSpinner, StatCard } from '../components/Feedback';
import { useToast } from '../context/ToastContext';
import { dashboardService } from '../services/dashboardService';
import { employeeService } from '../services/employeeService';
import { CHART_PALETTE } from '../utils/constants';
import { extractErrorMessage, formatCurrency } from '../utils/format';

function ReportTooltip({ active, payload, label, currency = false }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-plum text-white px-3.5 py-2 rounded-[10px] shadow-elevated text-xs border border-plum-muted">
      {label && <div className="font-semibold text-champagne-light mb-0.5">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx}>
          {entry.name}: <strong>{currency ? formatCurrency(entry.value) : entry.value}</strong>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, a] = await Promise.all([
        dashboardService.getStatistics(),
        dashboardService.getAnalytics(),
      ]);
      setStats(s);
      setAnalytics(a);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load workforce reports.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await employeeService.exportCsv();
      showToast('Full workforce CSV report downloaded.');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Export failed.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Generating workforce report..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const totalPayrollEst = analytics.department_stats.reduce(
    (sum, d) => sum + d.average_salary * d.total,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">Workforce Reports</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Compensation benchmarks, demographic balance, and exportable departmental summaries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => window.print()} className="pf-btn-secondary">
            <span className="material-icons-outlined text-[18px]">print</span>
            Print Report
          </button>
          <button type="button" onClick={handleExportCsv} disabled={exporting} className="pf-btn-primary">
            <span className="material-icons-outlined text-[18px]">download</span>
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="groups" label="Total Headcount" value={stats.total_employees} accent="dark" />
        <StatCard icon="verified_user" label="Active Rate" value={stats.total_employees ? `${Math.round((stats.active_employees / stats.total_employees) * 100)}%` : '0%'} hint={`${stats.active_employees} active`} accent="champagne" />
        <StatCard icon="payments" label="Average Salary" value={formatCurrency(stats.average_salary)} accent="plum" />
        <StatCard icon="account_balance_wallet" label="Est. Annual Payroll" value={formatCurrency(totalPayrollEst)} accent="ivory" />
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="pf-card p-6 lg:col-span-7 min-w-0">
          <h2 className="font-heading text-base font-bold text-plum mb-1">Average Salary by Department</h2>
          <p className="text-xs text-ink-secondary mb-5">Mean annual compensation per organizational unit</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.department_stats} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EE" vertical={false} />
                <XAxis dataKey="code" tick={{ fill: '#5A6070', fontSize: 12 }} axisLine={{ stroke: '#E5E7EE' }} tickLine={false} />
                <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} tick={{ fill: '#5A6070', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ReportTooltip currency />} cursor={{ fill: '#F6F7FA' }} />
                <Bar dataKey="average_salary" name="Avg Salary" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {analytics.department_stats.map((_, i) => (
                    <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="pf-card p-6 lg:col-span-5 min-w-0 flex flex-col">
          <h2 className="font-heading text-base font-bold text-plum mb-1">Gender Representation</h2>
          <p className="text-xs text-ink-secondary mb-4">Self-reported across active & historical records</p>
          <div className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.gender_distribution} dataKey="value" nameKey="name" innerRadius={54} outerRadius={84} paddingAngle={3} strokeWidth={0}>
                  {analytics.gender_distribution.map((_, idx) => (
                    <Cell key={idx} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ReportTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-auto pt-3 border-t border-line">
            {analytics.gender_distribution.map((g, idx) => (
              <div key={g.name} className="text-center p-2 rounded-[8px] bg-ivory-soft">
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-ink-secondary">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }} />
                  {g.name}
                </div>
                <div className="font-heading font-bold text-base text-plum mt-0.5">{g.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pf-card overflow-hidden">
        <div className="px-6 py-4 border-b border-line">
          <h2 className="font-heading text-base font-bold text-plum">Department Summary Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory-soft text-[11px] uppercase tracking-wider text-ink-secondary border-b border-line">
              <tr>
                <th className="px-6 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold text-right">Headcount</th>
                <th className="px-4 py-3 font-semibold text-right">Active</th>
                <th className="px-4 py-3 font-semibold text-right">Other Status</th>
                <th className="px-4 py-3 font-semibold text-right">Avg Salary</th>
                <th className="px-6 py-3 font-semibold text-right">Est. Payroll</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {analytics.department_stats.map((row) => (
                <tr key={row.department_id ?? 'unassigned'} className="hover:bg-ivory-soft/50">
                  <td className="px-6 py-3.5 font-semibold text-plum">{row.name}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary">{row.code}</td>
                  <td className="px-4 py-3.5 text-right font-semibold text-plum">{row.total}</td>
                  <td className="px-4 py-3.5 text-right text-champagne-deep font-medium">{row.active}</td>
                  <td className="px-4 py-3.5 text-right text-ink-secondary">{row.inactive}</td>
                  <td className="px-4 py-3.5 text-right text-plum">{formatCurrency(row.average_salary)}</td>
                  <td className="px-6 py-3.5 text-right font-semibold text-plum">{formatCurrency(row.average_salary * row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
