import React from 'react';
import { RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useAnalyticsData } from '../analytics/useAnalytics';
import type { EmployeeDetailResponse, Kpi } from '../analytics/types';
import {
  LEAD_STATUS_TONE,
  SEMANTIC,
  formatDateTime,
  formatNumber,
} from '../analytics/design';
import { KpiGrid } from '../analytics/KpiCard';
import { DateRangeFilter } from '../analytics/DateRangeFilter';
import { ChartPanel, ChartTooltip, LegendDot } from '../analytics/charts';
import { AnalyticsPageHeader, Badge, GhostButton, Panel, SectionTitle } from '../analytics/Surfaces';
import { EmptyState, ErrorState, SkeletonCards } from '../analytics/states';

// --------------------------------------------------------------------------
// EMPLOYEE PROFILE (analytics drill-down) — one person's full picture:
// client book, pipeline, activity, tasks, complaints and a unified
// chronological timeline of everything they touched in the period.
// --------------------------------------------------------------------------

const TICK = { fontSize: 10, fill: '#94a3b8', fontWeight: 600 } as const;

const TYPE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'activity', label: 'Activity' },
  { id: 'task', label: 'Tasks' },
  { id: 'complaint', label: 'Complaints' },
] as const;

const TIMELINE_TONE: Record<string, string> = {
  activity: 'info',
  task: 'positive',
  complaint: 'warning',
};

export const AnalyticsEmployeeDetailPage: React.FC<{
  employeeId: number;
  onBack: () => void;
  onNavigate: (view: string, leadId?: number) => void;
}> = ({ employeeId, onBack, onNavigate }) => {
  const { authFetch } = useAuth();
  const [type, setType] = React.useState<'all' | 'activity' | 'task' | 'complaint'>('all');

  const { data, loading, error, reload } = useAnalyticsData<EmployeeDetailResponse>(
    `employees/${employeeId}`,
    authFetch,
    type !== 'all' ? `type=${type}` : undefined
  );

  const summary = data?.summary || null;
  const summaryKpis: Kpi[] = React.useMemo(() => {
    if (!summary) return [];
    const delta = (current: number, previous: number) =>
      previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
    return [
      {
        key: 'assigned_clients',
        label: 'Assigned clients',
        value: summary.assignedClients,
        kind: 'stock',
        description: 'Clients currently assigned to this employee.',
        tone: 'info',
        previous: null,
        deltaPct: null,
      },
      {
        key: 'active_clients',
        label: 'Active clients',
        value: summary.activeClients,
        kind: 'stock',
        description: 'Assigned clients still inside the open pipeline.',
        tone: 'positive',
        previous: null,
        deltaPct: null,
      },
      {
        key: 'conversion_rate',
        label: 'Conversion rate',
        value: summary.conversionRate,
        kind: 'flow',
        description: 'Share of resolved clients that were won.',
        tone: 'info',
        previous: null,
        deltaPct: null,
      },
      {
        key: 'clients_created',
        label: 'Clients created',
        value: summary.clientsCreated,
        kind: 'flow',
        description: 'New client records created in this period.',
        tone: 'info',
        previous: summary.clientsCreatedPrev,
        deltaPct: delta(summary.clientsCreated, summary.clientsCreatedPrev),
      },
      {
        key: 'activities',
        label: 'Activities',
        value: summary.activities,
        kind: 'flow',
        description: 'Activity entries logged in this period.',
        tone: 'info',
        previous: summary.activitiesPrev,
        deltaPct: delta(summary.activities, summary.activitiesPrev),
      },
      {
        key: 'tasks_completed',
        label: 'Tasks done',
        value: summary.tasksCompleted,
        kind: 'flow',
        description: 'Tasks completed in this period.',
        tone: 'positive',
        previous: summary.tasksCompletedPrev,
        deltaPct: delta(summary.tasksCompleted, summary.tasksCompletedPrev),
      },
      {
        key: 'pending_tasks',
        label: 'Open tasks',
        value: summary.tasksPending,
        kind: 'stock',
        description: 'Tasks still open and assigned to this employee.',
        tone: 'warning',
        previous: null,
        deltaPct: null,
      },
      {
        key: 'open_complaints',
        label: 'Open complaints',
        value: summary.complaintsOpen,
        kind: 'stock',
        description: 'Complaints assigned and not yet resolved.',
        tone: 'negative',
        previous: null,
        deltaPct: null,
      },
    ];
  }, [summary]);

  const statusColor = (status: string) =>
    SEMANTIC[(LEAD_STATUS_TONE[status] as keyof typeof SEMANTIC) || 'neutral'];

  const hasTrend = (data?.trend || []).some((point) => point.created > 0 || point.actions > 0);

  return (
    <div className="space-y-4">
      <AnalyticsPageHeader
        eyebrow="Employee profile"
        title={data?.employee.name || `Employee #${employeeId}`}
        subtitle={
          data
            ? `${data.employee.email} · ${data.employee.role} · team member since ${formatDateTime(
                data.employee.created_at
              ).split(',')[0]}`
            : 'Full client book, activity, tasks and complaints for one team member.'
        }
        onBack={onBack}
        actions={
          <>
            <DateRangeFilter />
            <GhostButton onClick={reload} aria-label="Refresh profile">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </GhostButton>
          </>
        }
      />

      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {loading || !data ? (
        <SkeletonCards count={8} />
      ) : (
        <div className="space-y-4">
          {summary ? (
            <KpiGrid kpis={summaryKpis} />
          ) : (
            <EmptyState
              title="No measurable activity yet"
              reason="This employee has no assigned clients or recorded actions in the CRM."
              requirement="Assign a client or log an activity to populate this profile."
            />
          )}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartPanel
              title="Client book by stage"
              subtitle="Where this employee's clients sit right now"
              height={240}
              onRetry={reload}
              exportSpec={{
                filename: `employee-${employeeId}-stages.csv`,
                columns: ['Stage', 'Clients'],
                rows: data.statusCounts.map((s) => [s.status, s.count]),
              }}
            >
              {data.statusCounts.every((s) => s.count === 0) ? (
                <EmptyState
                  title="No clients in the book"
                  reason="No clients are assigned to this employee."
                  compact
                />
              ) : (
                <div style={{ height: 240 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.statusCounts}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                    >
                      <XAxis type="number" tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                      <YAxis
                        type="category"
                        dataKey="status"
                        tick={{ ...TICK, fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        width={92}
                      />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="count" name="Clients" radius={[0, 6, 6, 0]} barSize={16}>
                        {data.statusCounts.map((stage) => (
                          <Cell key={stage.status} fill={statusColor(stage.status)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>

            <ChartPanel
              title="Activity rhythm"
              subtitle={`Clients created vs actions logged, ${data.range.granularity}ly`}
              height={240}
              onRetry={reload}
              empty={!hasTrend ? 'Nothing was created or logged inside the selected dates.' : null}
              legend={
                <>
                  <LegendDot color={SEMANTIC.info} label="Clients created" />
                  <LegendDot color={SEMANTIC.positive} label="Actions logged" />
                </>
              }
              exportSpec={{
                filename: `employee-${employeeId}-trend.csv`,
                columns: ['Period', 'Clients created', 'Actions'],
                rows: data.trend.map((point) => [point.label, point.created, point.actions]),
              }}
            >
              <div style={{ height: 240 }} className="min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.trend} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barGap={3}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                    <Bar dataKey="created" name="Clients created" fill={SEMANTIC.info} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="actions" name="Actions logged" fill={SEMANTIC.positive} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel>
              <SectionTitle
                title="Complaint performance"
                subtitle="This employee's share of the queue"
              />
              <dl className="mt-3 space-y-2">
                {[
                  ['Total assigned', formatNumber(data.complaints.total)],
                  ['Still open', formatNumber(data.complaints.open)],
                  ['Resolved', formatNumber(data.complaints.resolved)],
                  ['Reopened', formatNumber(data.complaints.reopened)],
                  [
                    'Avg resolution',
                    data.complaints.avgResolutionHours === null
                      ? '—'
                      : `${formatNumber(Math.round(data.complaints.avgResolutionHours * 10) / 10)} h`,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800"
                  >
                    <dt className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {label}
                    </dt>
                    <dd className="text-[13px] font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>

            <div className="xl:col-span-2">
              <Panel>
                <SectionTitle
                  title="Unified timeline"
                  subtitle="Every activity, task and complaint event in the period"
                  icon={<RefreshCw className="h-4 w-4" />}
                  actions={
                    <div className="flex flex-wrap gap-1">
                      {TYPE_FILTERS.map((filter) => (
                        <button
                          key={filter.id}
                          type="button"
                          onClick={() => setType(filter.id)}
                          aria-pressed={type === filter.id}
                          className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition-colors ${
                            type === filter.id
                              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/30'
                              : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
                          }`}
                        >
                          {filter.label}
                        </button>
                      ))}
                    </div>
                  }
                />
                <div className="mt-3 max-h-[420px] space-y-0 overflow-y-auto pr-1">
                  {data.timeline.length === 0 ? (
                    <EmptyState
                      title="Nothing recorded here yet"
                      reason="No events match this filter inside the selected dates."
                      compact
                    />
                  ) : (
                    data.timeline.map((entry, index) => (
                      <div
                        key={`${entry.at}-${index}`}
                        className="flex gap-2.5 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800"
                      >
                        <Badge tone={TIMELINE_TONE[entry.type] || 'neutral'}>{entry.type}</Badge>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] font-bold text-slate-800 dark:text-slate-100">
                            {entry.title}
                          </p>
                          {entry.detail && (
                            <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                              {entry.detail}
                            </p>
                          )}
                          <p className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            {formatDateTime(entry.at)}
                            {entry.leadName ? ` · ${entry.leadName}` : ''}
                          </p>
                        </div>
                        {entry.leadId !== null && (
                          <GhostButton
                            onClick={() => onNavigate('lead-detail', entry.leadId as number)}
                            className="shrink-0 self-center"
                          >
                            Open
                          </GhostButton>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </Panel>
            </div>
          </div>


          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            {data.complaints.perClient.map((c) => (
              <Panel key={c.id} className="border-l-4 border-indigo-200 dark:border-indigo-500/30">
                <SectionTitle
                  title={`${c.clientName}${c.company ? ' · ' + c.company : ''}`}
                  subtitle={
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <Badge tone={c.status === 'Resolved' ? 'positive' : 'warning'}>
                        {c.status === 'Resolved' ? 'Resolved' : 'Active'}
                      </Badge>
                      {c.handler ? <span>Handled by {c.handler}</span> : null}
                      {c.reopened > 0 ? <span>Reopened {c.reopened}×</span> : null}
                      <span>Opened {formatDateTime(c.openedAt)}</span>
                      {c.resolvedAt ? <span>Resolved {formatDateTime(c.resolvedAt)}</span> : null}
                      <span>{c.messageCount} message{c.messageCount !== 1 ? 's' : ''}</span>
                    </div>
                  }
                />
                <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                  <div className="space-y-2">
                    {c.messages.map((m, i) => (
                      <div key={i} className={`flex gap-2 ${m.isClient ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-lg px-3 py-2 text-[11px] leading-relaxed ${
                            m.isClient
                              ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <p className="text-[10px] font-medium opacity-60">
                            {m.from} · {formatDateTime(m.at)}
                          </p>
                          <p className="mt-0.5">{m.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {c.events.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-2">
                      {c.events.map((e, i) => (
                        <div key={i} className="flex gap-2 text-[11px] items-start">
                          <Badge
                            tone={
                              e.type === 'closed'
                                ? 'positive'
                                : e.type === 'opened'
                                ? 'info'
                                : 'warning'
                            }
                          >
                            {e.type}
                          </Badge>
                          <p className="ml-1.5 text-slate-600 dark:text-slate-300">{e.detail}</p>
                          {e.actor ? <span className="ml-auto text-slate-400">{e.actor}</span> : null}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Panel>
            ))}
            {data.complaints.perClient.length === 0 && (
              <Panel>
                <SectionTitle
                  title="No complaints yet"
                  subtitle="This employee has no complaints in the selected period."
                />
                <EmptyState compact reason="No complaints have been opened or resolved for this employee." />
              </Panel>
            )}
          </div>

          <p className="text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            Compared with {data.range.previousFrom} → {data.range.previousTo} (previous{' '}
            {data.range.days} days).
          </p>
        </div>
      )}
    </div>
  );
};
