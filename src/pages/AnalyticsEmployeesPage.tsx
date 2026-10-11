import React from 'react';
import { AlertTriangle, ArrowRight, RefreshCw, Users } from 'lucide-react';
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
import type { EmployeeRow, EmployeesResponse } from '../analytics/types';
import { SEMANTIC, formatHours, formatPct } from '../analytics/design';
import { Avatar, KpiGrid } from '../analytics/KpiCard';
import { DateRangeFilter } from '../analytics/DateRangeFilter';
import { ChartPanel, ChartTooltip, LegendDot } from '../analytics/charts';
import { DataTable, type TableColumn } from '../analytics/DataTable';
import { AnalyticsPageHeader, GhostButton, Panel, SectionTitle } from '../analytics/Surfaces';
import { EmptyState, ErrorState, SkeletonCards } from '../analytics/states';

// --------------------------------------------------------------------------
// EMPLOYEE ANALYTICS CENTER — "how is my team performing?"
//
// Performance ranking, workload, completion, activity and complaint
// resolution for every staff member, with one-click drill-down into a
// single employee's profile. Every number comes from
// /api/analytics/employees — nothing is fabricated in the browser.
// --------------------------------------------------------------------------

const TICK = { fontSize: 10, fill: '#94a3b8', fontWeight: 600 } as const;

const workloadColor = (value: number) =>
  value >= 70 ? SEMANTIC.negative : value >= 40 ? SEMANTIC.warning : SEMANTIC.positive;

export const AnalyticsEmployeesPage: React.FC<{
  onNavigate: (view: string, leadId?: number) => void;
}> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const { data, loading, error, reload } = useAnalyticsData<EmployeesResponse>(
    'employees',
    authFetch
  );

  const charts = data?.charts;

  const columns: Array<TableColumn<EmployeeRow>> = [
    {
      key: 'name',
      header: 'Employee',
      value: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Avatar name={r.name} className="h-7 w-7 text-[10px]" />
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
              {r.name}
            </p>
            <p className="truncate text-[10px] text-slate-400">{r.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'assignedClients', header: 'Assigned', value: (r) => r.assignedClients, align: 'right' },
    { key: 'activeClients', header: 'Active', value: (r) => r.activeClients, align: 'right' },
    { key: 'completedClients', header: 'Won', value: (r) => r.completedClients, align: 'right' },
    { key: 'droppedClients', header: 'Lost', value: (r) => r.droppedClients, align: 'right' },
    {
      key: 'conversionRate',
      header: 'Conv. %',
      value: (r) => r.conversionRate,
      align: 'right',
      render: (r) => formatPct(r.conversionRate),
    },
    { key: 'activities', header: 'Activity', value: (r) => r.activities, align: 'right' },
    { key: 'tasksCompleted', header: 'Tasks done', value: (r) => r.tasksCompleted, align: 'right' },
    { key: 'tasksPending', header: 'Tasks open', value: (r) => r.tasksPending, align: 'right' },
    {
      key: 'complaintsOpen',
      header: 'Open complaints',
      value: (r) => r.complaintsOpen,
      align: 'right',
    },
    {
      key: 'workload',
      header: 'Workload',
      value: (r) => r.workload,
      align: 'right',
      render: (r) => (
        <span className="font-bold" style={{ color: workloadColor(r.workload) }}>
          {r.workload}
        </span>
      ),
    },
  ];

  const complaintRows = (charts?.complaintResolution || []).map((row, index) => ({
    ...row,
    id: index,
  }));
  const complaintColumns: Array<TableColumn<(typeof complaintRows)[number]>> = [
    { key: 'name', header: 'Employee', value: (r) => r.name },
    { key: 'resolved', header: 'Resolved', value: (r) => r.resolved, align: 'right' },
    { key: 'open', header: 'Open', value: (r) => r.open, align: 'right' },
    { key: 'reopened', header: 'Reopened', value: (r) => r.reopened, align: 'right' },
    {
      key: 'avgResolutionHours',
      header: 'Avg resolution',
      value: (r) => r.avgResolutionHours ?? -1,
      align: 'right',
      render: (r) => formatHours(r.avgResolutionHours),
    },
  ];

  return (
    <div className="space-y-4">
      <AnalyticsPageHeader
        eyebrow="Team intelligence"
        title="Employee analytics"
        subtitle="Ranking, workload, completion, activity and complaint resolution for every staff member. Change the date range and every number below updates. Click a row to open one employee's full profile."
        actions={
          <>
            <DateRangeFilter />
            <GhostButton onClick={reload} aria-label="Refresh employee analytics">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </GhostButton>
          </>
        }
      />

      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {loading || !data ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="space-y-4">
          <KpiGrid kpis={data.kpis} />

          <Panel>
            <SectionTitle
              title="Performance ranking"
              subtitle={`${data.filters.matched} of ${data.filters.total} staff members · click a row for the full profile`}
              icon={<Users className="h-4 w-4" />}
            />
            <div className="mt-3">
              <DataTable
                columns={columns}
                rows={data.rows}
                onRowClick={(row) => onNavigate('analytics-employee', row.id)}
                searchKeys={[(r) => r.name, (r) => r.email]}
                searchPlaceholder="Search staff by name or email…"
                emptyTitle="No staff members yet"
                emptyReason="Employees appear here as soon as they are added to the CRM."
                defaultSort={{ key: 'assignedClients', dir: 'desc' }}
              />
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartPanel
              title="Client distribution"
              subtitle="Assigned vs active clients per employee"
              height={240}
              onRetry={reload}
              legend={
                <>
                  <LegendDot color={SEMANTIC.info} label="Assigned" />
                  <LegendDot color={SEMANTIC.positive} label="Active" />
                </>
              }
              exportSpec={{
                filename: `employee-client-distribution-${data.range.from}-${data.range.to}.csv`,
                columns: ['Employee', 'Assigned', 'Active'],
                rows: (charts?.clientDistribution || []).map((r) => [r.name, r.assigned, r.active]),
              }}
            >
              {(charts?.clientDistribution || []).length === 0 ? (
                <EmptyState
                  title="No assigned clients yet"
                  reason="No client records are assigned to any staff member."
                  requirement="Assign clients to employees from the Leads page."
                  compact
                />
              ) : (
                <div style={{ height: 240 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts?.clientDistribution || []}
                      margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
                      barGap={3}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ ...TICK, fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        interval={0}
                      />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="assigned" name="Assigned" fill={SEMANTIC.info} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="active" name="Active" fill={SEMANTIC.positive} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>

            <ChartPanel
              title="Workload heat"
              subtitle="Composite load score per employee (clients + tasks + complaints)"
              height={240}
              onRetry={reload}
              legend={
                <>
                  <LegendDot color={SEMANTIC.positive} label="Light (<40)" />
                  <LegendDot color={SEMANTIC.warning} label="Medium (40-69)" />
                  <LegendDot color={SEMANTIC.negative} label="Heavy (70+)" />
                </>
              }
              exportSpec={{
                filename: `employee-workload-${data.range.from}-${data.range.to}.csv`,
                columns: ['Employee', 'Workload', 'Active clients', 'Open tasks', 'Open complaints'],
                rows: (charts?.workload || []).map((r) => [
                  r.name,
                  r.workload,
                  r.activeClients,
                  r.tasksPending,
                  r.complaintsOpen,
                ]),
              }}
            >
              {(charts?.workload || []).length === 0 ? (
                <EmptyState
                  title="No workload data"
                  reason="No staff members have measurable load in this period."
                  compact
                />
              ) : (
                <div style={{ height: 240 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts?.workload || []}
                      margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ ...TICK, fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        interval={0}
                      />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="workload" name="Workload" radius={[4, 4, 0, 0]}>
                        {(charts?.workload || []).map((entry) => (
                          <Cell key={entry.name} fill={workloadColor(entry.workload)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartPanel
              title="Completion comparison"
              subtitle="Closed-won vs closed-lost clients per employee"
              height={240}
              onRetry={reload}
              legend={
                <>
                  <LegendDot color={SEMANTIC.positive} label="Won" />
                  <LegendDot color={SEMANTIC.negative} label="Lost" />
                </>
              }
              exportSpec={{
                filename: `employee-completion-${data.range.from}-${data.range.to}.csv`,
                columns: ['Employee', 'Won', 'Lost'],
                rows: (charts?.completionComparison || []).map((r) => [r.name, r.completed, r.dropped]),
              }}
            >
              {(charts?.completionComparison || []).length === 0 ? (
                <EmptyState
                  title="No closed clients in this period"
                  reason="No client reached a Closed Won or Closed Lost state."
                  compact
                />
              ) : (
                <div style={{ height: 240 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts?.completionComparison || []}
                      margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
                      barGap={3}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ ...TICK, fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        interval={0}
                      />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="completed" name="Won" fill={SEMANTIC.positive} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="dropped" name="Lost" fill={SEMANTIC.negative} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>

            <ChartPanel
              title="Activity comparison"
              subtitle="Logged activity vs completed tasks per employee"
              height={240}
              onRetry={reload}
              legend={
                <>
                  <LegendDot color={SEMANTIC.info} label="Activity" />
                  <LegendDot color={SEMANTIC.positive} label="Tasks done" />
                </>
              }
              exportSpec={{
                filename: `employee-activity-${data.range.from}-${data.range.to}.csv`,
                columns: ['Employee', 'Activity', 'Tasks done', 'Total actions'],
                rows: (charts?.activityComparison || []).map((r) => [
                  r.name,
                  r.activities,
                  r.tasksCompleted,
                  r.actions,
                ]),
              }}
            >
              {(charts?.activityComparison || []).length === 0 ? (
                <EmptyState
                  title="No recorded activity in this period"
                  reason="Nobody logged notes or completed tasks inside these dates."
                  requirement="Activity appears automatically once employees log work."
                  compact
                />
              ) : (
                <div style={{ height: 240 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts?.activityComparison || []}
                      margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
                      barGap={3}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ ...TICK, fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        interval={0}
                      />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="activities" name="Activity" fill={SEMANTIC.info} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="tasksCompleted" name="Tasks done" fill={SEMANTIC.positive} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>
          </div>

          <Panel>
            <SectionTitle
              title="Complaint resolution"
              subtitle="Resolved, open and reopened complaints per employee"
              icon={<AlertTriangle className="h-4 w-4" />}
            />
            <div className="mt-3">
              <DataTable
                columns={complaintColumns}
                rows={complaintRows}
                onRowClick={() => onNavigate('analytics-complaints')}
                emptyTitle="No complaints assigned"
                emptyReason="No complaints are assigned to any staff member in this period."
              />
            </div>
          </Panel>

          <p className="text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            Workload is a composite of active clients, open tasks and open complaints. Flow
            metrics count the selected period; stock metrics show the current state.
          </p>
        </div>
      )}
    </div>
  );
};
