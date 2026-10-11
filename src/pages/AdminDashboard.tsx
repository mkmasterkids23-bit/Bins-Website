import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Inbox,
  MessageSquareText,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/AuthContext';
import { scopeMatches, subscribeDataChanged } from '../utils/liveSync';
import { AdminDashboardStats, LeadStatus } from '../types';
import { Panel, StatCard } from '../components/StatCard';

interface AdminDashboardProps {
  onNavigate: (view: string, leadId?: number, filterEmployeeId?: string) => void;
}

const statusOrder: Array<{ status: LeadStatus; label: string }> = [
  { status: 'New', label: 'New' },
  { status: 'Contacted', label: 'Contacted' },
  { status: 'Demo Scheduled', label: 'Demo scheduled' },
  { status: 'Negotiation', label: 'Negotiation' },
  { status: 'Closed Won', label: 'Closed won' },
  { status: 'Closed Lost', label: 'Closed lost' },
];

const stageColors = ['#6366f1', '#818cf8', '#a5b4fc', '#64748b', '#10b981', '#f87171'];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const { theme } = useTheme();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setError(null);
      const res = await authFetch('/api/dashboard/stats');
      if (!res.ok) throw new Error('Unable to load the latest dashboard statistics.');
      setStats((await res.json()) as AdminDashboardStats);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
      setError(err instanceof Error ? err.message : 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) void fetchStats();
      }),
    [fetchStats]
  );

  // External form submissions cannot broadcast a data-changed event (they
  // come from a visitor's browser), so poll quietly and refresh on focus so
  // the Recent Activity feed shows new clients without a manual reload.
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchStats();
    }, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void fetchStats();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchStats]);

  const employeeBreakdown = stats?.employeeBreakdown ?? [];
  const regionBreakdown = stats?.regionBreakdown ?? [];
  const clientTrend = stats?.clientTrend ?? [];
  const complaints = stats?.complaints;
  const tasks = stats?.tasksOverview;
  const maxWorkload = Math.max(1, ...employeeBreakdown.map((employee) => Number(employee.lead_count || 0)));
  const maxRegionClients = Math.max(1, ...regionBreakdown.map((region) => Number(region.lead_count || 0)));
  const pipelineData = useMemo(
    () =>
      statusOrder.map(({ status, label }) => ({
        stage: label,
        count: Number(stats?.statusCounts?.[status] || 0),
      })),
    [stats]
  );
  const complaintData = useMemo(
    () =>
      [
        { name: 'Open', value: Number(complaints?.active || 0), color: '#f59e0b' },
        { name: 'Closed', value: Number(complaints?.resolved || 0), color: '#10b981' },
      ].filter((row) => row.value > 0),
    [complaints]
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-rose-600 dark:text-rose-400" />
          <div>
            <h1 className="text-sm font-bold text-rose-900">Dashboard data is unavailable</h1>
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{error || 'No dashboard data was returned.'}</p>
            <button
              type="button"
              onClick={() => void fetchStats()}
              className="mt-3 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-700 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Executive Command Center
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live from database
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Workforce, clients, pipeline, workload and complaints at a glance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('leads')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Inbox className="h-3.5 w-3.5" /> All clients
          </button>
          <button
            type="button"
            onClick={() => onNavigate('employees')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/15"
          >
            <Users className="h-3.5 w-3.5" /> Employees
          </button>
          <button
            type="button"
            onClick={() => onNavigate('complaints')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <MessageSquareText className="h-3.5 w-3.5" /> Complaints
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <BarChart3 className="h-3.5 w-3.5" /> Reports <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Total employees"
          value={stats.totalEmployees ?? 0}
          detail={`${stats.adminCount ?? 0} admins · ${stats.employeeCount ?? 0} employees`}
          icon={<Users />}
          tone="indigo"
          onClick={() => onNavigate('employees')}
        />
        <StatCard
          label="Total clients"
          value={stats.totalLeads}
          detail={`${stats.unassignedLeads} unassigned`}
          icon={<Inbox />}
          tone="sky"
          onClick={() => onNavigate('leads')}
        />
        <StatCard
          label="New clients"
          value={stats.newClients?.last30 ?? 0}
          detail={`${stats.newClients?.last7 ?? 0} in the last 7 days`}
          icon={<TrendingUp />}
          tone="emerald"
        />
        <StatCard
          label="Open complaints"
          value={complaints?.active ?? 0}
          detail={`${complaints?.resolved ?? 0} closed · ${complaints?.reopenedComplaints ?? 0} reopened`}
          icon={<MessageSquareText />}
          tone="amber"
          onClick={() => onNavigate('complaints')}
        />
        <StatCard
          label="Pipeline value"
          value={`$${Number(stats.totalPipelineValue || 0).toLocaleString()}`}
          detail={`$${Number(stats.wonRevenue || 0).toLocaleString()} won`}
          icon={<DollarSign />}
          tone="emerald"
        />
        <StatCard
          label="Task completion"
          value={`${tasks?.completed ?? 0}/${tasks?.total ?? 0}`}
          detail={`${tasks?.pending ?? 0} pending · ${stats.winRate}% win rate`}
          icon={<CheckCircle2 />}
          tone="violet"
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Client acquisition</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">New clients by month</p>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={clientTrend} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="acqGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: theme === 'dark' ? '1px solid #334155' : '1px solid #e2e8f0',
                  background: theme === 'dark' ? '#0f172a' : '#ffffff',
                  color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" name="New clients" fill="url(#acqGrad)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Complaints by status</h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Current active and resolved conversations</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400"
            >
              View all
            </button>
          </div>
          {complaintData.length > 0 ? (
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie
                    data={complaintData}
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={72}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                    strokeWidth={0}
                  >
                    {complaintData.map((row) => (
                      <Cell key={row.name} fill={row.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: theme === 'dark' ? '1px solid #334155' : '1px solid #e2e8f0',
                      background: theme === 'dark' ? '#0f172a' : '#ffffff',
                      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 text-xs">
                {complaintData.map((row) => (
                  <p key={row.name} className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                    <span className="h-2.5 w-2.5 rounded-full shadow" style={{ backgroundColor: row.color }} />
                    {row.name}: {row.value}
                  </p>
                ))}
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  {complaints?.reopenedComplaints ?? 0} complaints have been reopened
                </p>
              </div>
            </div>
          ) : (
            <div className="flex h-[180px] items-center justify-center text-xs text-slate-400 dark:text-slate-500">
              No complaints recorded.
            </div>
          )}
        </Panel>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Clients by pipeline stage</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Live distribution across the sales pipeline</p>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={pipelineData} margin={{ top: 8, right: 8, left: -8, bottom: 12 }}>
              <XAxis
                dataKey="stage"
                tick={{ fontSize: 10, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }}
                interval={0}
                tickLine={false}
                axisLine={false}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: theme === 'dark' ? '1px solid #334155' : '1px solid #e2e8f0',
                  background: theme === 'dark' ? '#0f172a' : '#ffffff',
                  color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" name="Clients" radius={[6, 6, 0, 0]} maxBarSize={38}>
                {pipelineData.map((row, index) => (
                  <Cell key={row.stage} fill={stageColors[index]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel>
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Team workload</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Active clients per employee</p>
          </div>
          {employeeBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={employeeBreakdown} margin={{ top: 8, right: 8, left: -8, bottom: 12 }}>
                <defs>
                  <linearGradient id="workGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#6366f1" />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 9, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }}
                  interval={0}
                  tickLine={false}
                  axisLine={false}
                  angle={-25}
                  textAnchor="end"
                  height={55}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: theme === 'dark' ? '1px solid #334155' : '1px solid #e2e8f0',
                    background: theme === 'dark' ? '#0f172a' : '#ffffff',
                    color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="lead_count" name="Active clients" fill="url(#workGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[230px] items-center justify-center text-xs text-slate-400 dark:text-slate-500">
              No employee workload data.
            </div>
          )}
        </Panel>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Team workload & performance</h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Compare each workload here, then open a profile from the employee directory.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('employees')}
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:text-indigo-400"
            >
              Employee directory
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Employee</th>
                  <th className="px-3 py-2.5 text-right">Clients</th>
                  <th className="px-3 py-2.5 text-right">Pipeline</th>
                  <th className="px-3 py-2.5 text-right">Pending tasks</th>
                  <th className="px-3 py-2.5 text-right">Open complaints</th>
                  <th className="px-3 py-2.5 text-right">Workload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {employeeBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                      No employee data.
                    </td>
                  </tr>
                ) : (
                  employeeBreakdown.map((employee) => {
                    const load = Math.min(
                      100,
                      Math.round((Number(employee.lead_count || 0) / maxWorkload) * 100)
                    );
                    const loadColor =
                      load > 80 ? 'bg-rose-500' : load > 55 ? 'bg-amber-500' : 'bg-emerald-500';
                    return (
                      <tr
                        key={employee.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">{employee.name}</td>
                        <td className="px-3 py-2.5 text-right">{employee.lead_count}</td>
                        <td className="px-3 py-2.5 text-right">
                          ${Number(employee.pipeline_value || 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right">{employee.pending_tasks ?? 0}</td>
                        <td className="px-3 py-2.5 text-right">{employee.active_complaints ?? 0}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-2">
                            <div className="h-1.5 w-16 rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className={`h-1.5 rounded-full ${loadColor}`}
                                style={{ width: `${load}%` }}
                              />
                            </div>
                            <span className="w-8 text-right text-[11px] text-slate-500 dark:text-slate-400">{load}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Panel>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Regional coverage</h2>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">Client distribution by region</p>
        </div>
        <div className="space-y-3">
          {regionBreakdown.length > 0 ? (
            regionBreakdown.map((region) => {
              const count = Number(region.lead_count || 0);
              return (
                <div key={region.region} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 truncate text-[11px] text-slate-600 dark:text-slate-300">
                    {region.region || 'Other'}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-400"
                      style={{ width: `${Math.min(100, (count / maxRegionClients) * 100)}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-[11px] text-slate-500 dark:text-slate-400">{count}</span>
                </div>
              );
            })
          ) : (
            <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">No region data.</p>
          )}
        </div>
      </div>
    </section>
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent activity</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Latest client notes recorded by the team</p>
          </div>
          <Activity className="h-4 w-4 text-slate-400 dark:text-slate-500" />
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {stats.recentActivity.length > 0 ? (
            stats.recentActivity.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => onNavigate('leads', item.lead_id)}
                className="flex w-full items-start gap-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <ClipboardList className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {item.author_name} · {item.lead_name}
                    {item.lead_company ? ` (${item.lead_company})` : ''}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">{item.note}</p>
                </div>
                <time className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
                  {new Date(item.created_at).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
              </button>
            ))
          ) : (
            <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">No recent activity yet.</p>
          )}
        </div>
      </section>
    </div>
  );
};
