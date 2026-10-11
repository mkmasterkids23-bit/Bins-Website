import React from 'react';
import { MessageSquareText, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useAnalyticsData } from '../analytics/useAnalytics';
import type {
  ComplaintClientRow,
  ComplaintEmployeeRow,
  ComplaintsResponse,
} from '../analytics/types';
import { SEMANTIC, formatDateTime, formatHours } from '../analytics/design';
import { KpiGrid } from '../analytics/KpiCard';
import { DateRangeFilter } from '../analytics/DateRangeFilter';
import { ChartPanel, ChartTooltip, LegendDot } from '../analytics/charts';
import { DataTable, type TableColumn } from '../analytics/DataTable';
import { AnalyticsPageHeader, Badge, GhostButton, Panel, SectionTitle } from '../analytics/Surfaces';
import { ErrorState, SkeletonCards } from '../analytics/states';

// --------------------------------------------------------------------------
// COMPLAINT ANALYTICS — "where is service quality breaking down?"
//
// Opened vs resolved flow over time, per-employee resolution performance
// and the most recently touched client complaints. Data comes from
// /api/analytics/complaints.
// --------------------------------------------------------------------------

const TICK = { fontSize: 10, fill: '#94a3b8', fontWeight: 600 } as const;

const complaintTone = (status: string) =>
  status === 'Resolved' ? 'positive' : 'warning';

export const AnalyticsComplaintsPage: React.FC<{
  onNavigate: (view: string, leadId?: number) => void;
}> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const { data, loading, error, reload } = useAnalyticsData<ComplaintsResponse>(
    'complaints',
    authFetch
  );

  const employeeColumns: Array<TableColumn<ComplaintEmployeeRow>> = [
    {
      key: 'name',
      header: 'Employee',
      value: (r) => r.name,
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
            {r.name}
          </p>
          <p className="truncate text-[10px] text-slate-400">{r.role}</p>
        </div>
      ),
    },
    { key: 'assigned', header: 'Assigned', value: (r) => r.assigned, align: 'right' },
    { key: 'open', header: 'Open', value: (r) => r.open, align: 'right' },
    { key: 'resolved', header: 'Resolved', value: (r) => r.resolved, align: 'right' },
    { key: 'reopened', header: 'Reopened', value: (r) => r.reopened, align: 'right' },
    {
      key: 'avgResolutionHours',
      header: 'Avg resolution',
      value: (r) => r.avgResolutionHours ?? -1,
      align: 'right',
      render: (r) => formatHours(r.avgResolutionHours),
    },
  ];

  const clientColumns: Array<TableColumn<ComplaintClientRow>> = [
    {
      key: 'clientName',
      header: 'Client',
      value: (r) => r.clientName,
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
            {r.clientName}
          </p>
          {r.company && <p className="truncate text-[10px] text-slate-400">{r.company}</p>}
        </div>
      ),
    },
    {
      key: 'handler',
      header: 'Handler',
      value: (r) => r.handler || '',
      render: (r) => r.handler || '—',
    },
    {
      key: 'status',
      header: 'Status',
      value: (r) => r.status,
      render: (r) => <Badge tone={complaintTone(r.status)}>{r.status}</Badge>,
    },
    { key: 'reopened', header: 'Reopens', value: (r) => r.reopened, align: 'right' },
    {
      key: 'openedAt',
      header: 'Opened',
      value: (r) => r.openedAt,
      render: (r) => formatDateTime(r.openedAt),
    },
    {
      key: 'resolutionHours',
      header: 'Resolution time',
      value: (r) => r.resolutionHours ?? -1,
      align: 'right',
      render: (r) => formatHours(r.resolutionHours),
    },
  ];

  const hasTrend = (data?.trend || []).some(
    (point) => point.opened > 0 || point.resolved > 0 || point.reopened > 0
  );

  return (
    <div className="space-y-4">
      <AnalyticsPageHeader
        eyebrow="Service quality"
        title="Complaint analytics"
        subtitle="Opened vs resolved complaints over time, per-employee resolution performance and the most recently touched client complaints. Everything reflects the selected date range."
        actions={
          <>
            <DateRangeFilter />
            <GhostButton onClick={reload} aria-label="Refresh complaint analytics">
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

          <ChartPanel
            title="Complaint flow"
            subtitle={`Opened, resolved and reopened per ${data.range.granularity}`}
            height={260}
            onRetry={reload}
            empty={!hasTrend ? 'No complaint movement was recorded inside the selected dates.' : null}
            legend={
              <>
                <LegendDot color={SEMANTIC.warning} label="Opened" />
                <LegendDot color={SEMANTIC.positive} label="Resolved" />
                <LegendDot color={SEMANTIC.negative} label="Reopened" />
              </>
            }
            exportSpec={{
              filename: `complaint-flow-${data.range.from}-${data.range.to}.csv`,
              columns: ['Period', 'Opened', 'Resolved', 'Reopened'],
              rows: data.trend.map((point) => [point.label, point.opened, point.resolved, point.reopened]),
            }}
          >
            <div style={{ height: 260 }} className="min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.trend} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} minTickGap={24} />
                  <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="opened" name="Opened" fill={SEMANTIC.warning} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill={SEMANTIC.positive} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="reopened" name="Reopened" fill={SEMANTIC.negative} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartPanel>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel>
              <SectionTitle
                title="Resolution by employee"
                subtitle="Who carries the load and who closes fast"
                icon={<MessageSquareText className="h-4 w-4" />}
              />
              <div className="mt-3">
                <DataTable
                  columns={employeeColumns}
                  rows={data.byEmployee.map((row) => ({ ...row }))}
                  onRowClick={(row) => onNavigate('analytics-employee', row.id)}
                  searchKeys={[(r) => r.name]}
                  searchPlaceholder="Search employee…"
                  emptyTitle="No complaint handlers"
                  emptyReason="No complaints are assigned to any staff member."
                />
              </div>
            </Panel>

            <Panel>
              <SectionTitle
                title="Latest client complaints"
                subtitle="Most recently touched first — click to open the client profile"
              />
              <div className="mt-3">
                <DataTable
                  columns={clientColumns}
                  rows={data.byClient}
                  onRowClick={(row) => onNavigate('analytics-client', row.leadId)}
                  searchKeys={[(r) => r.clientName, (r) => r.company || '', (r) => r.handler || '']}
                  searchPlaceholder="Search client, company or handler…"
                  emptyTitle="No complaints in this period"
                  emptyReason="No complaint was opened inside the selected dates."
                />
              </div>
            </Panel>
          </div>

          <p className="text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            Resolution time is measured from open to resolved, in hours. Reopened counts
            complaints that came back after being resolved at least once.
          </p>
        </div>
      )}
    </div>
  );
};
