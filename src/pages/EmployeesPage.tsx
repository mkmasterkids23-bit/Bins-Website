import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Key,
  Pencil,
  Search,
  Eye,
  Shield,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Check,
  X,
  Briefcase,
  Layers,
  MessageSquareText,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { broadcastDataChanged, scopeMatches, subscribeDataChanged } from '../utils/liveSync';
import { AdminDashboardStats, User as UserType } from '../types';
import { EmployeeProfilePage } from './EmployeeProfilePage';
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

export const EmployeesPage: React.FC<{ onNavigate?: (view: string, leadId?: number) => void }> = ({ onNavigate }) => {
  const { authFetch, user: currentUser } = useAuth();
  const [employees, setEmployees] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamStats, setTeamStats] = useState<AdminDashboardStats | null>(null);
  const [teamStatsLoading, setTeamStatsLoading] = useState(true);
  const [teamStatsError, setTeamStatsError] = useState<string | null>(null);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState<UserType | null>(null);
  const [showResetModal, setShowResetModal] = useState<UserType | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<UserType | null>(null);

  // Form states
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    email: '',
    tempPassword: '',
    role: 'employee',
  });
  const [editEmployee, setEditEmployee] = useState({ name: '', email: '', role: 'employee' });
  const [resetPassword, setResetPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // List view: search, role filter, and the drill-down into one employee's
  // full profile (performance cards + complaint & chat history tab).
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'employee'>('all');
  const [selectedEmployee, setSelectedEmployee] = useState<UserType | null>(null);

  // Staff self-view: when a non-admin opens the Employees menu they land
  // directly on their own progress page (own stats + clients + chat).
  // Admins keep the full team hub below.
  const selfEmployee: UserType | null =
    currentUser && currentUser.role !== 'admin'
      ? {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role as UserType['role'],
        }
      : null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.users || []);
      }
    } catch (err) {
      console.error('Failed to load employees:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamStats = async () => {
    try {
      setTeamStatsError(null);
      const res = await authFetch('/api/dashboard/stats');
      if (!res.ok) throw new Error('Unable to load live team performance data.');
      setTeamStats((await res.json()) as AdminDashboardStats);
    } catch (err) {
      console.error('Failed to load team performance:', err);
      setTeamStatsError(
        err instanceof Error ? err.message : 'Unable to load live team performance data.'
      );
    } finally {
      setTeamStatsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchTeamStats();
  }, []);

  const isAdmin = currentUser?.role === 'admin';

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, 'staff')) {
          fetchEmployees();
          fetchTeamStats();
        } else if (scopeMatches(scope, 'leads')) {
          fetchTeamStats();
        }
      }),
    [authFetch, currentUser?.role]
  );

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!newEmployee.name || !newEmployee.email || !newEmployee.tempPassword) {
      setFormError('All fields are required');
      return;
    }

    try {
      const res = await authFetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEmployee),
      });

      const data = await res.json();
      if (res.ok) {
        setShowAddModal(false);
        setNewEmployee({ name: '', email: '', tempPassword: '', role: 'employee' });
        // The new hire signs in with exactly the email + password the admin
        // just typed; broadcast so every employee dropdown appends them now.
        showToast(
          data.user
            ? `${data.user.name} added — they can sign in with ${data.user.email}`
            : 'New employee account created successfully'
        );
        broadcastDataChanged('staff');
      } else {
        setFormError(data.error || 'Failed to create employee');
      }
    } catch (err) {
      setFormError('Network error. Please try again.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showResetModal || !resetPassword) return;

    try {
      const res = await authFetch(`/api/users/${showResetModal.id}/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: resetPassword }),
      });

      if (res.ok) {
        setShowResetModal(null);
        setResetPassword('');
        showToast(`Password reset for ${showResetModal.name}`);
      } else {
        const data = await res.json();
        setFormError(data.error || 'Failed to reset password');
      }
    } catch (err) {
      setFormError('Network error');
    }
  };

  const handleDeleteEmployee = async () => {
    if (!showDeleteConfirm) return;
    try {
      const res = await authFetch(`/api/users/${showDeleteConfirm.id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setShowDeleteConfirm(null);
        showToast(`Employee ${showDeleteConfirm.name} removed — dropped from every dropdown`);
        // Deletion is persisted in the DB (leads/tasks/rules released) and this
        // broadcast makes every employee dropdown refetch so the removed email
        // can never be offered again.
        broadcastDataChanged('staff');
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || 'Failed to remove employee');
      }
    } catch (err) {
      console.error('Error deleting employee:', err);
    }
  };

  const openEditModal = (emp: UserType) => {
    setFormError(null);
    setEditEmployee({ name: emp.name, email: emp.email, role: emp.role || 'employee' });
    setShowEditModal(emp);
  };

  const handleEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditModal) return;
    setFormError(null);

    if (!editEmployee.name.trim() || !editEmployee.email.trim()) {
      setFormError('Name and email are required');
      return;
    }

    try {
      const res = await authFetch(`/api/users/${showEditModal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editEmployee.name.trim(),
          email: editEmployee.email.trim(),
          role: editEmployee.role,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowEditModal(null);
        showToast(`Employee ${data.user?.name || showEditModal.name} updated`);
        broadcastDataChanged('staff');
      } else {
        setFormError(data.error || 'Failed to update employee');
      }
    } catch (err) {
      setFormError('Network error. Please try again.');
    }
  };

  // Derived list-view data: summary cards + searchable/filterable rows.
  const summary = {
    total: employees.length,
    admins: employees.filter((emp) => emp.role === 'admin').length,
    reps: employees.filter((emp) => emp.role === 'employee').length,
    clients: employees.reduce((sum, emp) => sum + Number(emp.active_lead_count || 0), 0),
  };
  const avgClients = summary.reps > 0 ? (summary.clients / summary.reps).toFixed(1) : '0';
  const performanceRows = teamStats?.employeeBreakdown || [];
  const pipelineRows = [
    { stage: 'New', count: Number(teamStats?.statusCounts?.New || 0) },
    { stage: 'Contacted', count: Number(teamStats?.statusCounts?.Contacted || 0) },
    { stage: 'Demo', count: Number(teamStats?.statusCounts?.['Demo Scheduled'] || 0) },
    { stage: 'Negotiation', count: Number(teamStats?.statusCounts?.Negotiation || 0) },
    { stage: 'Won', count: Number(teamStats?.statusCounts?.['Closed Won'] || 0) },
    { stage: 'Lost', count: Number(teamStats?.statusCounts?.['Closed Lost'] || 0) },
  ];
  const complaintRows = [
    { name: 'Open', value: Number(teamStats?.complaints?.active || 0), color: '#f59e0b' },
    { name: 'Closed', value: Number(teamStats?.complaints?.resolved || 0), color: '#10b981' },
  ].filter((row) => row.value > 0);
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredEmployees = employees.filter((emp) => {
    const roleOk = roleFilter === 'all' || emp.role === roleFilter;
    const searchOk =
      !normalizedSearch ||
      [emp.name, emp.email].some((value) =>
        String(value || '').toLowerCase().includes(normalizedSearch)
      );
    return roleOk && searchOk;
  });

  // Drill-down: one employee's complete profile (statistic cards, client
  // list, complaint & lead chat history) replaces the list view.
  // Staff always see their own profile — no back button needed.
  if (selfEmployee) {
    return <EmployeeProfilePage employee={selfEmployee} onNavigate={onNavigate} />;
  }
  if (selectedEmployee) {
    return (
      <EmployeeProfilePage
        employee={selectedEmployee}
        onBack={() => setSelectedEmployee(null)}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Employees
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Review team statistics, workload, client progress and complete employee histories.
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setShowAddModal(true);
              }}
              id="add-employee-modal-btn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Employee</span>
            </button>
          </div>
        )}
      </div>

          {teamStatsError && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              <span>{teamStatsError}</span>
              <button
                type="button"
                onClick={fetchTeamStats}
                className="shrink-0 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              ['Employees', teamStats?.employeeCount ?? summary.reps, 'Staff members', <Users key="employees" />],
              ['Clients', teamStats?.totalLeads ?? 0, 'Total active client records', <Layers key="clients" />],
              ['New clients', teamStats?.newClients?.last30 ?? 0, 'Added in the last 30 days', <TrendingUp key="new-clients" />],
              ['Open complaints', teamStats?.complaints?.active ?? 0, 'Currently active', <MessageSquareText key="open-complaints" />],
              ['Closed complaints', teamStats?.complaints?.resolved ?? 0, 'Resolved conversations', <CheckCircle2 key="closed-complaints" />],
              ['Reopened complaints', teamStats?.complaints?.reopenedComplaints ?? 0, 'Reopened at least once', <RefreshCw key="reopened-complaints" />],
            ].map(([label, value, detail, icon]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {label}
                    </p>
                    <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {teamStatsLoading ? '—' : value}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{detail}</p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 [&>svg]:h-4 [&>svg]:w-4">
                    {icon}
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Clients by employee</h2>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">Assigned client workload</p>
              </div>
              {performanceRows.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={performanceRows} margin={{ top: 8, right: 8, left: -16, bottom: 12 }}>
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 9 }}
                      interval={0}
                      tickLine={false}
                      axisLine={false}
                      angle={-25}
                      textAnchor="end"
                      height={55}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="lead_count" name="Clients" fill="#818cf8" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[220px] items-center justify-center text-xs text-slate-400 dark:text-slate-500">
                  {teamStatsLoading ? 'Loading team data...' : 'No employee workload yet.'}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Complaint status</h2>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">Open compared with closed conversations</p>
              </div>
              {complaintRows.length > 0 ? (
                <div className="flex items-center justify-center gap-2">
                  <ResponsiveContainer width="60%" height={220}>
                    <PieChart>
                      <Pie
                        data={complaintRows}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {complaintRows.map((row) => (
                          <Cell key={row.name} fill={row.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2 text-xs">
                    {complaintRows.map((row) => (
                      <p key={row.name} className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: row.color }} />
                        {row.name}: {row.value}
                      </p>
                    ))}
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      {teamStats?.complaints?.reopenedComplaints ?? 0} reopened
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex h-[220px] items-center justify-center text-xs text-slate-400 dark:text-slate-500">
                  {teamStatsLoading ? 'Loading complaint data...' : 'No complaints yet.'}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Client progress</h2>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">Clients at each pipeline stage</p>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={pipelineRows} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <XAxis dataKey="stage" tick={{ fontSize: 9 }} interval={0} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Clients" fill="#34d399" radius={[3, 3, 0, 0]}>
                    {pipelineRows.map((row, index) => (
                      <Cell
                        key={row.stage}
                        fill={['#6366f1', '#818cf8', '#a5b4fc', '#64748b', '#10b981', '#f87171'][index]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

      {/* Team member directory */}
      {/* Non-admin notice */}
      {!isAdmin && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Administrator access required</p>
            <p className="mt-0.5 leading-relaxed text-amber-800 dark:text-amber-200">
              Assigning employees to a specific website checklist is an admin-only rule. Sign in
              with the admin account (<span className="font-semibold">Admin@gmail.com</span>) and
              open Settings → Employees &amp; Rules → Routing Rules to manage it.
            </p>
          </div>
        </div>
      )}

      {/* Search + role filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search employees"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 py-2 pl-8 pr-3 text-xs text-slate-900 dark:text-white focus:border-indigo-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(
            [
              ['all', `All (${summary.total})`],
              ['admin', `Admins (${summary.admins})`],
              ['employee', `Employees (${summary.reps})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRoleFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                roleFilter === key
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">All employees</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Select a team member to see their individual metrics and full client conversation history.
          </p>
        </div>
        {teamStatsLoading && (
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400" role="status">Refreshing team data...</span>
        )}
      </div>

      {/* Employees Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300" id="employees-table">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Clients</th>
                  <th className="py-3 px-4 text-right">Demos</th>
                  <th className="py-3 px-4 text-right">Open complaints</th>
                  <th className="py-3 px-4 text-right">Handled complaints</th>
                  <th className="py-3 px-4">Added On</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">
                      No employees match your search.
                    </td>
                  </tr>
                )}
                {filteredEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className="cursor-pointer hover:bg-slate-50/70 transition-colors"
                    title="Open full employee profile"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10 font-bold text-indigo-700 dark:text-indigo-300 text-xs">
                          {emp.name.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-bold text-slate-900 dark:text-white">{emp.name}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-slate-200">{emp.email}</td>

                    <td className="py-3.5 px-4">
                      {emp.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 uppercase">
                          <Shield className="h-3 w-3" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300 uppercase">
                          Employee
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                        {performanceRows.find((row) => row.id === emp.id)?.lead_count ??
                          emp.active_lead_count ??
                          0}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {performanceRows.find((row) => row.id === emp.id)?.demo_count ?? 0}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {performanceRows.find((row) => row.id === emp.id)?.active_complaints ?? 0}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {performanceRows.find((row) => row.id === emp.id)?.total_complaints ?? 0}
                    </td>

                    <td className="py-3.5 px-4 text-slate-400 dark:text-slate-500 text-[11px]">
                      {emp.created_at ? new Date(emp.created_at).toLocaleDateString() : '—'}
                    </td>

                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedEmployee(emp);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        title="Open full profile & complaint history"
                      >
                        <Eye className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                        <span>Profile</span>
                      </button>
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          openEditModal(emp);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/15 transition-colors"
                        title="Edit employee information"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          setFormError(null);
                          setResetPassword('');
                          setShowResetModal(emp);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        title="Reset Password"
                      >
                        <Key className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                        <span>Reset Pass</span>
                      </button>

                      {emp.id !== currentUser?.id && (
                        <button
                          onClick={(event) => {
                            event.stopPropagation();
                            setShowDeleteConfirm(emp);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                          title="Remove Employee"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add Employee */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add New Team Member</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateEmployee} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                  placeholder="e.g. David Miller"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                  placeholder="david@company.com"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Temporary Password
                </label>
                <input
                  type="text"
                  required
                  value={newEmployee.tempPassword}
                  onChange={(e) =>
                    setNewEmployee({ ...newEmployee, tempPassword: e.target.value })
                  }
                  placeholder="e.g. Employee@123"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Role</label>
                <select
                  value={newEmployee.role}
                  onChange={(e) => setNewEmployee({ ...newEmployee, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                >
                  <option value="employee">Sales Representative (Employee)</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Employee */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Employee Information</h3>
              <button
                onClick={() => setShowEditModal(null)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Update name, email or role for{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">{showEditModal.name}</span>. Use
              &quot;Reset Pass&quot; to change the password.
            </p>

            {formError && (
              <div className="mt-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleEditEmployee} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editEmployee.name}
                  onChange={(e) => setEditEmployee({ ...editEmployee, name: e.target.value })}
                  placeholder="e.g. David Miller"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={editEmployee.email}
                  onChange={(e) => setEditEmployee({ ...editEmployee, email: e.target.value })}
                  placeholder="david@company.com"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Role</label>
                <select
                  value={editEmployee.role}
                  onChange={(e) => setEditEmployee({ ...editEmployee, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                >
                  <option value="employee">Sales Representative (Employee)</option>
                  <option value="admin">Administrator</option>
                  <option value="client">Client Portal</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset Password */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Reset Password</h3>
              <button
                onClick={() => setShowResetModal(null)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Set a new password for <span className="font-semibold text-slate-800 dark:text-slate-100">{showResetModal.name}</span>.
            </p>

            {formError && (
              <div className="mt-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  New Password
                </label>
                <input
                  type="text"
                  required
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="At least 6 characters..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetModal(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  Save New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog: Delete Employee */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Remove Employee</h3>
            </div>

            <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to remove <span className="font-bold text-slate-900 dark:text-white">{showDeleteConfirm.name}</span>?
              Their historical leads will be retained and set to <span className="font-semibold text-amber-700 dark:text-amber-300">Unassigned</span>.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteEmployee}
                className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700"
              >
                Confirm Removal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
