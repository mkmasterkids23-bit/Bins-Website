import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Inbox,
  MessageSquareText,
  MonitorPlay,
  RefreshCw,
  Shield,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ComplaintHistoryEntry,
  ComplaintSummary,
  EmployeeComplaintBook,
  EmployeeLeadBook,
  EmployeeProfileStats,
  User,
} from '../types';

interface EmployeeProfilePageProps {
  employee: User;
  onBack: () => void;
  /** Passed through so client rows can open the lead detail screen. */
  onNavigate?: (view: string, leadId?: number) => void;
}

const dateTime = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

const dateOnly = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString([], { dateStyle: 'medium' }) : '—';

/** One performance metric card on the employee profile. */
const MetricCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  tone: string;
}> = ({ label, value, hint, icon, tone }) => (
  <div className="rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {label}
        </p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
        {hint && <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>}
      </div>
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&>svg]:h-4 [&>svg]:w-4 ${tone}`}
      >
        {icon}
      </div>
    </div>
  </div>
);

/**
 * Timeline row: one conversation turn (message bubble) OR one lifecycle
 * status change (centered chip). Together they replay the FULL history.
 */
const HistoryEntryRow: React.FC<{
  entry: ComplaintHistoryEntry;
  showComplaint?: boolean;
}> = ({ entry, showComplaint = false }) => {
  if (entry.kind === 'message') {
    const staff = entry.sender_type === 'staff';
    return (
      <div className={`flex gap-2.5 ${staff ? 'flex-row-reverse' : 'flex-row'}`}>
        <div
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
            staff ? 'bg-indigo-100 text-indigo-700 dark:text-indigo-300' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 dark:text-slate-400'
          }`}
        >
          {(entry.sender_name || (staff ? 'S' : 'C')).slice(0, 1).toUpperCase()}
        </div>
        <div className={`max-w-[80%] ${staff ? 'text-right' : ''}`}>
          <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            {entry.sender_name || (staff ? 'Staff' : 'Client')}
            {showComplaint && entry.client_name ? ` · ${entry.client_name}` : ''}
          </p>
          <div
            className={`mt-1 whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-xs leading-5 ${
              staff
                ? 'rounded-tr-md bg-indigo-600 text-white'
                : 'rounded-tl-md border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 dark:text-slate-200'
            }`}
          >
            {entry.body}
          </div>
          <p className={`mt-1 text-[9px] text-slate-400 dark:text-slate-500 ${staff ? 'text-right' : ''}`}>
            {dateTime(entry.created_at)}
          </p>
        </div>
      </div>
    );
  }

  // Lifecycle event chip (opened / reassigned / closed / reopened).
  const eventStyles: Record<string, { icon: React.ReactNode; cls: string; label: string }> = {
    opened: {
      icon: <MessageSquareText className="h-3 w-3" />,
      cls: 'border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
      label: 'Complaint opened',
    },
    reassigned: {
      icon: <RefreshCw className="h-3 w-3" />,
      cls: 'border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300',
      label: 'Reassigned',
    },
    closed: {
      icon: <CheckCircle2 className="h-3 w-3" />,
      cls: 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      label: 'Marked as resolved',
    },
    reopened: {
      icon: <AlertCircle className="h-3 w-3" />,
      cls: 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300',
      label: 'Reopened',
    },
  };
  const style = eventStyles[entry.event_type || 'opened'] || eventStyles.opened;
  let detail = entry.note || '';
  if (entry.event_type === 'reassigned') {
    detail = `Handler: ${entry.from_assignee_name || 'Unassigned'} → ${
      entry.to_assignee_name || 'Unassigned'
    }`;
  } else if (entry.event_type === 'reopened' && entry.actor_name) {
    detail = `Triggered by ${entry.actor_name}'s reply`;
  } else if (entry.event_type === 'opened' && entry.actor_name) {
    detail = `Opened by ${entry.actor_name}`;
  } else if (entry.event_type === 'closed' && entry.actor_name) {
    detail = `Resolved by ${entry.actor_name}`;
  }

  return (
    <div className="flex items-center justify-center gap-2 py-1">
      <div
        className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold ${style.cls}`}
      >
        {style.icon}
        <span className="truncate">
          {style.label}
          {detail ? ` · ${detail}` : ''}
        </span>
        <span className="font-normal opacity-70">{dateTime(entry.created_at)}</span>
      </div>
      {showComplaint && entry.client_name && (
        <span className="shrink-0 text-[9px] text-slate-400 dark:text-slate-500">{entry.client_name}</span>
      )}
    </div>
  );
};

export const EmployeeProfilePage: React.FC<EmployeeProfilePageProps> = ({
  employee,
  onBack,
  onNavigate,
}) => {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState<EmployeeProfileStats | null>(null);
  const [book, setBook] = useState<EmployeeComplaintBook | null>(null);
  const [leadBook, setLeadBook] = useState<EmployeeLeadBook | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'clients' | 'history'>('overview');
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);
  const [historyScope, setHistoryScope] = useState<'conversation' | 'all'>('conversation');
  const [clientSearch, setClientSearch] = useState('');
  const [clientStatusFilter, setClientStatusFilter] = useState('all');
  // Chat-history view filter: 'all' = every chat + clients who never complained,
  // 'opened' = active complaint chats, 'resolved' = closed complaint chats.
  const [historyFilter, setHistoryFilter] = useState<'all' | 'opened' | 'resolved'>('all');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, historyRes, leadHistoryRes] = await Promise.all([
        authFetch(`/api/users/${employee.id}/stats`),
        authFetch(`/api/users/${employee.id}/history`),
        authFetch(`/api/users/${employee.id}/lead-history`),
      ]);
      if (!statsRes.ok) {
        const body = await statsRes.json().catch(() => ({}));
        throw new Error(body.error || 'Could not load employee performance stats.');
      }
      if (!historyRes.ok) {
        const body = await historyRes.json().catch(() => ({}));
        throw new Error(body.error || 'Could not load the employee complaint and chat history.');
      }
      const statsData = await statsRes.json();
      setStats(statsData);
      const historyData = await historyRes.json();
      setBook(historyData);
      if (leadHistoryRes.ok) setLeadBook((await leadHistoryRes.json()) as EmployeeLeadBook);
      setSelectedComplaintId((prev) =>
        prev && historyData.complaints?.some((c: ComplaintSummary) => c.id === prev)
          ? prev
          : historyData.complaints?.[0]?.id || null
      );
    } catch (err) {
      console.error('Failed to load employee profile:', err);
      setError(err instanceof Error ? err.message : 'Could not load this employee profile.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, employee.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const complaints = useMemo(() => book?.complaints || [], [book]);
  const openedComplaints = useMemo(
    () => complaints.filter((complaint) => complaint.status === 'Active'),
    [complaints]
  );
  const resolvedComplaints = useMemo(
    () => complaints.filter((complaint) => complaint.status === 'Resolved'),
    [complaints]
  );
  // Clients on this book who never opened a complaint — the "Show all" view
  // lists them too, so no client on this employee's book is hidden from admin.
  const clientsWithoutComplaint = useMemo(() => {
    const withComplaint = new Set(complaints.map((complaint) => complaint.lead_id));
    return (leadBook?.leads || []).filter((lead) => !withComplaint.has(lead.id));
  }, [complaints, leadBook]);
  const filteredComplaints = useMemo(
    () =>
      historyFilter === 'opened'
        ? openedComplaints
        : historyFilter === 'resolved'
          ? resolvedComplaints
          : complaints,
    [historyFilter, complaints, openedComplaints, resolvedComplaints]
  );
  const timeline = useMemo(() => {
    if (!book) return [] as ComplaintHistoryEntry[];
    if (historyScope === 'all') {
      // "Show all" replays the whole timeline (opened AND closed); the
      // Opened / Resolved views only replay the chats currently listed.
      if (historyFilter === 'all') return book.history;
      const visibleIds = new Set(filteredComplaints.map((complaint) => complaint.id));
      return book.history.filter(
        (entry) => entry.complaint_id !== undefined && visibleIds.has(entry.complaint_id)
      );
    }
    return book.history.filter((entry) => entry.complaint_id === selectedComplaintId);
  }, [book, historyScope, historyFilter, filteredComplaints, selectedComplaintId]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const cards = stats?.cards;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-700 dark:border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
            title="Back to employees"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
            {employee.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{employee.name}</h1>
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                  employee.role === 'admin'
                    ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300'
                }`}
              >
                {employee.role === 'admin' ? (
                  <Shield className="h-3 w-3" />
                ) : (
                  <UserIcon className="h-3 w-3" />
                )}
                {employee.role}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {employee.email} · Joined {dateOnly(employee.created_at)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchData}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4" /> {error}
        </div>
      )}

      {/* Performance cards — every number comes from /api/users/:id/stats */}
      {cards && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <MetricCard
            label="Total clients"
            value={cards.totalClients}
            hint={`${cards.wonClients} won`}
            icon={<Inbox />}
            tone="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
          />
          <MetricCard
            label="Demos"
            value={cards.demos}
            hint="in Demo Scheduled"
            icon={<MonitorPlay />}
            tone="bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400"
          />
          <MetricCard
            label="Submissions"
            value={cards.submissions}
            hint="via website form"
            icon={<ClipboardList />}
            tone="bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400"
          />
          <MetricCard
            label="Tasks"
            value={`${cards.tasksCompleted}/${cards.tasks}`}
            hint={`${cards.tasksPending} pending`}
            icon={<CheckCircle2 />}
            tone="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          />
          <MetricCard
            label="Pipeline value"
            value={`$${Number(cards.activePipeline || 0).toLocaleString()}`}
            hint={`$${Number(cards.wonRevenue || 0).toLocaleString()} won`}
            icon={<DollarSign />}
            tone="bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400"
          />
          <MetricCard
            label="Complaints handled"
            value={cards.complaintsHandled}
            hint="total conversations"
            icon={<MessageSquareText />}
            tone="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 dark:text-slate-400"
          />
          <MetricCard
            label="Open complaints"
            value={cards.complaintsOpen}
            hint="active now"
            icon={<AlertCircle />}
            tone="bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400"
          />
          <MetricCard
            label="Closed complaints"
            value={cards.complaintsClosed}
            hint="resolved"
            icon={<CheckCircle2 />}
            tone="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          />
          <MetricCard
            label="Reopened"
            value={cards.complaintsReopened}
            hint={`${cards.reopenEvents} reopen event${cards.reopenEvents === 1 ? '' : 's'}`}
            icon={<RefreshCw />}
            tone="bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400"
          />
          <MetricCard
            label="Win rate"
            value={
              cards.totalClients > 0
                ? `${Math.round((cards.wonClients / cards.totalClients) * 100)}%`
                : '—'
            }
            hint={`${cards.wonClients} of ${cards.totalClients} clients`}
            icon={<TrendingUp />}
            tone="bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400"
          />
        </section>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 dark:border-slate-800">
        {(
          [
            ['overview', 'Overview'],
            ['clients', `Clients & Lead Chat (${leadBook?.totalClients ?? stats?.recentClients.length ?? 0})`],
            ['history', `Complaint & Chat History (${complaints.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
              tab === key
                ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ---------- Overview tab ---------- */}
      {tab === 'overview' && stats && (
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Pipeline status distribution */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Pipeline status</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Where this employee's clients stand</p>
            <div className="mt-4 space-y-3">
              {Object.entries(stats.statusCounts as Record<string, number>).map(
                ([status, count]) => {
                  const max = Math.max(
                    1,
                    ...Object.values(stats.statusCounts as Record<string, number>)
                  );
                  const pct = Math.round((count / max) * 100);
                  return (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-600 dark:text-slate-300 dark:text-slate-400">{status}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{count}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
                }
              )}
            </div>
          </div>

          {/* Recent clients */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs lg:col-span-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent clients</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Newest clients in this employee's book</p>
            {stats.recentClients.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">No clients assigned yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recentClients.map((client) => (
                  <div key={client.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {client.name}
                        {client.company ? ` · ${client.company}` : ''}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">
                        Added {dateOnly(client.created_at)}
                        {client.estimated_value
                          ? ` · $${Number(client.estimated_value).toLocaleString()}`
                          : ''}
                      </p>
                    </div>
                    <span className="shrink-0 rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 dark:text-slate-400">
                      {client.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tasks */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs lg:col-span-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Assigned tasks</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {stats.cards.tasksPending} pending · {stats.cards.tasksCompleted} completed
            </p>
            {stats.recentTasks.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">No tasks assigned.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recentTasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{task.title}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">
                        {task.lead_name ? `${task.lead_name} · ` : ''}Due {dateOnly(task.due_date)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold ${
                        task.status === 'completed'
                          ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : task.status === 'in_progress'
                            ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300'
                            : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {task.status === 'completed'
                        ? 'Completed'
                        : task.status === 'in_progress'
                          ? 'In Progress'
                          : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Complaint snapshot */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Complaint handling</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">Live from the complaint system</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                ['Open', stats.complaints.active, 'text-amber-600 dark:text-amber-400 dark:text-amber-400'],
                ['Closed', stats.complaints.resolved, 'text-emerald-600 dark:text-emerald-400 dark:text-emerald-400'],
                ['Reopened', stats.complaints.reopenedComplaints, 'text-rose-600 dark:text-rose-400 dark:text-rose-400'],
                ['Total', stats.complaints.total, 'text-slate-900 dark:text-white'],
              ].map(([label, value, cls]) => (
                <div key={String(label)} className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {label}
                  </p>
                  <p className={`mt-0.5 text-xl font-bold ${cls}`}>{value}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTab('history')}
              className="mt-4 w-full rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-2 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/15"
            >
              Open full complaint & chat history
            </button>
          </div>
        </div>
      )}

      {/* ---------- Clients & Lead Chat tab ---------- */}
      {tab === 'clients' && (
        <div className="grid min-h-[520px] gap-4 xl:grid-cols-[minmax(280px,0.75fr)_minmax(0,1.25fr)]">
          <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <div className="border-b border-slate-100 dark:border-slate-800/60 dark:border-slate-800/50 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">All clients</h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {leadBook?.totalClients ?? 0} clients · {leadBook?.totalMessages ?? 0} chat messages · click a client to open it
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Search clients..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 dark:border-slate-800 px-2.5 py-1.5 text-[11px] focus:border-indigo-400 focus:outline-none"
                />
                <select
                  value={clientStatusFilter}
                  onChange={(e) => setClientStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 dark:border-slate-800 px-2 py-1.5 text-[11px] text-slate-600 dark:text-slate-300 dark:text-slate-400"
                >
                  <option value="all">All statuses</option>
                  {Array.from(new Set((leadBook?.leads || []).map((l) => l.status))).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="max-h-[560px] divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto">
              {(leadBook?.leads || [])
                .filter((l) =>
                  (clientStatusFilter === 'all' || l.status === clientStatusFilter) &&
                  (`${l.name} ${l.company || ''} ${l.email}`.toLowerCase().includes(clientSearch.toLowerCase()))
                )
                .map((client) => (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => onNavigate?.('lead-detail', client.id)}
                    className="block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {client.name}{client.company ? ` · ${client.company}` : ''}
                      </p>
                      <span className="shrink-0 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600 dark:text-slate-300 dark:text-slate-400">
                        {client.status}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="truncate">{client.email}</span>
                      {(client.notes_count || 0) > 0 && (
                        <span className="shrink-0 rounded bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 font-semibold text-indigo-600 dark:text-indigo-400">
                          {client.notes_count} msgs
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              {(leadBook?.leads || []).length === 0 && (
                <p className="px-4 py-10 text-center text-xs text-slate-400 dark:text-slate-500">No clients assigned yet.</p>
              )}
            </div>
          </section>
          <section className="flex flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <div className="border-b border-slate-100 dark:border-slate-800/60 dark:border-slate-800/50 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Lead chat history — all clients</h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Every note and activity entry, oldest first</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 dark:bg-slate-800/40 p-4">
              {(leadBook?.activity || []).length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">No lead chat history yet.</p>
              ) : (
                (leadBook?.activity || []).map((msg) => (
                  <div key={msg.id} className="rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 dark:text-slate-300">
                        {msg.author_name} <span className="font-normal text-slate-400 dark:text-slate-500">· {msg.lead_name}{msg.lead_company ? ` (${msg.lead_company})` : ''}</span>
                      </span>
                      <span className="shrink-0 text-slate-400 dark:text-slate-500">{dateTime(msg.created_at)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-800 dark:text-slate-100 dark:text-slate-200">{msg.note}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* ---------- Complaint & Chat History tab ---------- */}
      {tab === 'history' && (
        <div className="grid min-h-[520px] gap-4 xl:grid-cols-[minmax(280px,0.75fr)_minmax(0,1.25fr)]">
          {/* Conversation list */}
          <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 dark:border-slate-800/50 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Conversations</h2>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  {filteredComplaints.length === complaints.length
                    ? `${complaints.length} complaint${complaints.length === 1 ? '' : 's'} on this book`
                    : `Showing ${filteredComplaints.length} of ${complaints.length} complaints`}
                  {historyFilter === 'all' && clientsWithoutComplaint.length > 0
                    ? ` · ${clientsWithoutComplaint.length} client${clientsWithoutComplaint.length === 1 ? '' : 's'} with no complaint`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 dark:border-slate-800/60 dark:border-slate-800/50 px-4 py-2.5">
              {([
                ['all', `Show all (${complaints.length + clientsWithoutComplaint.length})`],
                ['opened', `Opened (${openedComplaints.length})`],
                ['resolved', `Resolved (${resolvedComplaints.length})`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setHistoryFilter(key);
                    const stillVisible =
                      key === 'all' ||
                      (selectedComplaintId !== null &&
                        (key === 'opened' ? openedComplaints : resolvedComplaints).some(
                          (complaint) => complaint.id === selectedComplaintId
                        ));
                    if (!stillVisible) setHistoryScope('all');
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    historyFilter === key
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="max-h-[560px] divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto">
              {filteredComplaints.length === 0 &&
                !(historyFilter === 'all' && clientsWithoutComplaint.length > 0) && (
                  <p className="p-6 text-center text-xs text-slate-400 dark:text-slate-500">
                    {historyFilter === 'opened'
                      ? 'No opened complaints right now.'
                      : historyFilter === 'resolved'
                        ? 'No resolved complaints yet.'
                        : "No complaints for this employee's clients yet."}
                  </p>
                )}
              {filteredComplaints.map((complaint) => (
                  <button
                    key={complaint.id}
                    type="button"
                    onClick={() => {
                      setHistoryScope('conversation');
                      setSelectedComplaintId(complaint.id);
                    }}
                    className={`block w-full p-3.5 text-left transition ${
                      historyScope === 'conversation' && selectedComplaintId === complaint.id
                        ? 'bg-indigo-50/70'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {complaint.client_name}
                          {complaint.company ? ` · ${complaint.company}` : ''}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-400 dark:text-slate-500">
                          Opened {dateOnly(complaint.opened_at)} · {complaint.message_count} message
                          {complaint.message_count === 1 ? '' : 's'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          complaint.status === 'Active'
                            ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {complaint.status}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                      {complaint.assigned_to_name && (
                        <span className="truncate">Handler: {complaint.assigned_to_name}</span>
                      )}
                      {complaint.reopened_count > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-50 dark:bg-rose-500/10 px-1.5 py-0.5 font-semibold text-rose-600 dark:text-rose-400">
                          <RefreshCw className="h-2.5 w-2.5" />
                          {complaint.reopened_count} reopened
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              {historyFilter === 'all' &&
                clientsWithoutComplaint.map((lead) => (
                  <button
                    key={`no-complaint-${lead.id}`}
                    type="button"
                    onClick={() => onNavigate?.('leads', lead.id)}
                    className="block w-full p-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {lead.name}
                          {lead.company ? ` · ${lead.company}` : ''}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-400 dark:text-slate-500">
                          No complaint yet · client on this employee's book
                        </p>
                      </div>
                      <span className="shrink-0 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">
                        No chat
                      </span>
                    </div>
                  </button>
                ))}
            </div>
            {complaints.length > 0 && (
              <div className="border-t border-slate-100 dark:border-slate-800/60 dark:border-slate-800/50 p-3">
                <button
                  type="button"
                  onClick={() => setHistoryScope(historyScope === 'all' ? 'conversation' : 'all')}
                  className={`w-full rounded-lg px-3 py-2 text-[11px] font-semibold transition ${
                    historyScope === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 dark:border-slate-800 text-slate-600 dark:text-slate-300 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {historyScope === 'all'
                    ? 'Showing ALL conversations · switch to one'
                    : 'Show merged timeline of ALL conversations'}
                </button>
              </div>
            )}
          </section>

          {/* Full chronological timeline */}
          <section className="flex flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 dark:border-slate-800/50 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {historyScope === 'all'
                    ? 'All conversations — complete timeline'
                    : 'Complete chronological history'}
                </h2>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Every message and status change (opened · reassigned · responded · closed ·
                  reopened), oldest first
                </p>
              </div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 dark:bg-slate-800/40 p-4">
              {timeline.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                  No conversation or status history yet.
                </p>
              ) : (
                timeline.map((entry) => (
                  <HistoryEntryRow
                    key={`${entry.kind}-${entry.id}`}
                    entry={entry}
                    showComplaint={historyScope === 'all'}
                  />
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};


