import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Filter,
  Inbox,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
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
import { useAuth } from '../context/AuthContext';
import { useAnalyticsData } from '../analytics/useAnalytics';
import type { Kpi, OverviewResponse, TeamRow } from '../analytics/types';
import { SEMANTIC, SERIES, formatDateTime, formatNumber } from '../analytics/design';
import { KpiGrid } from '../analytics/KpiCard';
import { DateRangeFilter } from '../analytics/DateRangeFilter';
import { ChartPanel, ChartTooltip, LegendDot } from '../analytics/charts';
import { Badge, GhostButton, Panel, SectionTitle } from '../analytics/Surfaces';
import { EmptyState, ErrorState, SkeletonCards } from '../analytics/states';
import {
  RecentActivity,
  SourceList,
  TeamSnapshot,
} from '../analytics/elements';

// --------------------------------------------------------------------------
// ADMIN ANALYTICS OVERVIEW — "what is happening in my business right now?"
// Six primary KPIs, trend + pipeline spine, team snapshot, recent activity.
// Every number comes from /api/analytics/overview; nothing is fabricated.
// --------------------------------------------------------------------------

export type AnalyticsNavigate = (view: string, leadId?: number) => void;

const TICK = { fontSize: 10, fill: '#94a3b8', fontWeight: 600 } as const;

export const AnalyticsOverviewPage: React.FC<{ onNavigate: AnalyticsNavigate }> = ({
  onNavigate,
}) => {
  const { authFetch } = useAuth();
  const { data, loading, error, reload } = useAnalyticsData<OverviewResponse>(
    'overview',
    authFetch
  );

  const pipeline = data?.pipeline;
  const hasPipeline = (pipeline?.stages || []).some((s) => s.count > 0);
  const hasTrend = (data?.trends.clients || []).some((r) => r.new > 0 || r.deleted > 0);
  const hasActivity = (data?.trends.activity || []).some(
    (r) => r.activities > 0 || r.tasksCompleted > 0
  );

  const drill = (kpi: Kpi) => {
    if (['total_clients', 'new_clients', 'active_clients', 'conversion_rate'].includes(kpi.key)) {
      onNavigate('analytics-clients');
    } else if (kpi.key === 'open_complaints') {
      onNavigate('analytics-complaints');
    } else if (kpi.key === 'pending_tasks') {
      onNavigate('tasks');
    }
  };

  return (
    <div className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-indigo-500 dark:text-indigo-400">
              Command center
            </p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Business overview
            </h1>
            <p className="mt-1 max-w-3xl text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              What is happening in the business right now. Tap any KPI card to drill into the
              records behind it — flow metrics count the selected period, the rest show the
              current state.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DateRangeFilter />
            <GhostButton onClick={reload} aria-label="Refresh analytics">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </GhostButton>
          </div>
        </div>
      </Panel>

      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {loading || !data ? (
        <SkeletonCards count={8} />
      ) : (
        <div className="space-y-4">
          <KpiGrid kpis={data.primaryKpis} onDrill={drill} />
          <details className="group rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-[12px] font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white [&::-webkit-details-marker]:hidden">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              All metrics for this period
              <span className="ml-auto text-[10.5px] font-semibold text-slate-400">
                {data.secondaryKpis.length} more
              </span>
            </summary>
            <div className="mt-3">
              <KpiGrid kpis={data.secondaryKpis} onDrill={drill} />
            </div>
          </details>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
            <div className="xl:col-span-3">
              <ChartPanel
                title="Net client growth"
                subtitle={`New vs removed clients, ${data.range.granularity}ly`}
                height={250}
                onRetry={reload}
                legend={
                  <>
                    <LegendDot color={SEMANTIC.info} label="New" />
                    <LegendDot color={SEMANTIC.positive} label="Net" />
                  </>
                }
                exportSpec={{
                  filename: `client-growth-${data.range.from}-${data.range.to}.csv`,
                  columns: ['Period', 'New', 'Removed', 'Net'],
                  rows: data.trends.clients.map((r) => [r.label, r.new, r.deleted, r.net]),
                }}
              >
                {!hasTrend ? (
                  <EmptyState
                    title="No client movement in this period"
                    reason="No clients were created or removed between the selected dates."
                    requirement="Widen the date range to see the growth line."
                    compact
                  />
                ) : (
                  <div style={{ height: 250 }} className="min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={data.trends.clients}
                        margin={{ top: 4, right: 4, left: -14, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="ovNew" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={SEMANTIC.info} stopOpacity={0.3} />
                            <stop offset="100%" stopColor={SEMANTIC.info} stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="ovNet" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={SEMANTIC.positive} stopOpacity={0.3} />
                            <stop offset="100%" stopColor={SEMANTIC.positive} stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} minTickGap={24} />
                        <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1' }} />
                        <Area type="monotone" dataKey="new" name="New" stroke={SEMANTIC.info} strokeWidth={2} fill="url(#ovNew)" dot={false} />
                        <Area type="monotone" dataKey="net" name="Net" stroke={SEMANTIC.positive} strokeWidth={2} fill="url(#ovNet)" dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartPanel>
            </div>
            <div className="xl:col-span-2">
              <ChartPanel
                title="Client pipeline"
                subtitle="Current stage distribution"
                height={250}
                onRetry={reload}
                exportSpec={{
                  filename: `client-pipeline-${data.range.from}-${data.range.to}.csv`,
                  columns: ['Stage', 'Count', 'Share %'],
                  rows: (pipeline?.stages || []).map((s) => [s.status, s.count, s.sharePct]),
                }}
              >
                {!hasPipeline ? (
                  <EmptyState
                    title="No clients to distribute"
                    reason="There are no client records in the CRM right now."
                    compact
                  />
                ) : (
                  <div style={{ height: 250 }} className="min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={pipeline?.stages || []}
                        margin={{ top: 4, right: 4, left: -14, bottom: 0 }}
                        layout="vertical"
                      >
                        <XAxis type="number" tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="status" tick={{ ...TICK, fontSize: 9 }} axisLine={false} tickLine={false} width={86} />
                        <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                        <Bar dataKey="count" name="Clients" radius={[0, 6, 6, 0]} barSize={18}>
                          {(pipeline?.stages || []).map((s, i) => (
                            <Cell key={s.status} fill={SERIES[i % SERIES.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartPanel>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <ChartPanel
              title="Business activity"
              subtitle="Recorded actions and completed tasks"
              height={220}
              onRetry={reload}
              legend={
                <>
                  <LegendDot color={SEMANTIC.info} label="Activity" />
                  <LegendDot color={SEMANTIC.positive} label="Tasks done" />
                </>
              }
              exportSpec={{
                filename: `activity-trend-${data.range.from}-${data.range.to}.csv`,
                columns: ['Period', 'Activities', 'Tasks completed'],
                rows: data.trends.activity.map((r) => [r.label, r.activities, r.tasksCompleted]),
              }}
            >
              {!hasActivity ? (
                <EmptyState
                  title="No recorded activity in this period"
                  reason="Nobody logged notes or completed tasks inside these dates."
                  requirement="Activity appears automatically once employees log work."
                  compact
                />
              ) : (
                <div style={{ height: 220 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.trends.activity} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barGap={3}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="activities" name="Activity" fill={SEMANTIC.info} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="tasksCompleted" name="Tasks done" fill={SEMANTIC.positive} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>
            <ChartPanel
              title="Client sources"
              subtitle="Where clients came from"
              height={220}
              onRetry={reload}
              exportSpec={{
                filename: `client-sources-${data.range.from}-${data.range.to}.csv`,
                columns: ['Source', 'Clients', 'Share %'],
                rows: data.sources.map((s) => [s.source, s.count, s.sharePct]),
              }}
            >
              {data.sources.length === 0 ? (
                <EmptyState
                  title="No source data yet"
                  reason="Clients in the CRM have no recorded source."
                  compact
                />
              ) : (
                <SourceList sources={data.sources} />
              )}
            </ChartPanel>
            <Panel>
              <SectionTitle
                title="Meetings"
                subtitle="Schedule health"
                icon={<CalendarCheck2 className="h-4 w-4" />}
              />
              <dl className="mt-3 space-y-2">
                {[
                  ['Upcoming (from today)', formatNumber(data.meetings.upcoming)],
                  ['Scheduled in period', formatNumber(data.meetings.inPeriod)],
                  ['Completed in period', formatNumber(data.meetings.completedInPeriod)],
                  ['Cancelled in period', formatNumber(data.meetings.cancelledInPeriod)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800">
                    <dt className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</dt>
                    <dd className="text-[13px] font-extrabold tabular-nums text-slate-900 dark:text-white">{value}</dd>
                  </div>
                ))}
              </dl>
              <GhostButton className="mt-3 w-full justify-center" onClick={() => onNavigate('schedule')}>
                Open schedule
                <ArrowRight className="h-3.5 w-3.5" />
              </GhostButton>
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel>
              <SectionTitle
                title="Team snapshot"
                subtitle="Who is active, who is loaded"
                icon={<Users className="h-4 w-4" />}
                actions={
                  <GhostButton onClick={() => onNavigate('analytics-employees')}>
                    Employee center
                    <ArrowRight className="h-3.5 w-3.5" />
                  </GhostButton>
                }
              />
              <TeamSnapshot rows={data.team} onSelect={(id) => onNavigate('analytics-employee', id)} />
            </Panel>
            <Panel>
              <SectionTitle
                title="Latest activity"
                subtitle="Newest recorded actions across the CRM"
                icon={<Activity className="h-4 w-4" />}
                actions={
                  <GhostButton onClick={() => onNavigate('leads')}>
                    Open clients
                    <ArrowRight className="h-3.5 w-3.5" />
                  </GhostButton>
                }
              />
              <RecentActivity items={data.recentActivity} onOpenLead={(id) => onNavigate('lead-detail', id)} />
            </Panel>
          </div>
          <p className="text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            Compared with {data.range.previousFrom} → {data.range.previousTo} (previous {data.range.days} days) ·{' '}
            stock metrics show the current state, flow metrics count the selected period.
          </p>
        </div>
      )}
    </div>
  );
};


