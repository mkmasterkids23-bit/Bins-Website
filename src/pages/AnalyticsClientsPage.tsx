import React from 'react';
import { Filter, RefreshCw, Search } from 'lucide-react';
import {
  Area,
  AreaChart,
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
import type { ClientListRow, ClientsResponse } from '../analytics/types';
import {
  LEAD_STATUSES,
  LEAD_STATUS_TONE,
  SEMANTIC,
  SERIES,
  formatDate,
  formatNumber,
  formatPct,
} from '../analytics/design';
import { KpiGrid } from '../analytics/KpiCard';
import { DateRangeFilter } from '../analytics/DateRangeFilter';
import { ChartPanel, ChartTooltip, LegendDot } from '../analytics/charts';
import { DataTable, type TableColumn } from '../analytics/DataTable';
import { AnalyticsPageHeader, Badge, GhostButton, Panel, SectionTitle } from '../analytics/Surfaces';
import { EmptyState, ErrorState, SkeletonCards } from '../analytics/states';
import { SourceList } from '../analytics/elements';

// --------------------------------------------------------------------------
// CLIENT ANALYTICS CENTER — "what is happening across my client book?"
//
// Lifecycle funnel, net growth, acquisition sources, per-handler ownership
// and the full filterable client record list. Filters are applied
// server-side so the whole page (KPIs, charts and table) reflects them.
// --------------------------------------------------------------------------

const TICK = { fontSize: 10, fill: '#94a3b8', fontWeight: 600 } as const;

export const AnalyticsClientsPage: React.FC<{
  onNavigate: (view: string, leadId?: number) => void;
}> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const [status, setStatus] = React.useState('');
  const [source, setSource] = React.useState('');
  const [searchInput, setSearchInput] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);

  // Debounce the search box so typing does not fire a request per keystroke.
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const extra = React.useMemo(() => {
    const parts = [`page=${page}`, 'pageSize=25'];
    if (status) parts.push(`status=${encodeURIComponent(status)}`);
    if (source) parts.push(`source=${encodeURIComponent(source)}`);
    if (search) parts.push(`search=${encodeURIComponent(search)}`);
    return parts.join('&');
  }, [status, source, search, page]);

  const { data, loading, error, reload } = useAnalyticsData<ClientsResponse>(
    'clients',
    authFetch,
    extra
  );

  const clientColumns: Array<TableColumn<ClientListRow>> = [
    {
      key: 'name',
      header: 'Client',
      value: (r) => r.name,
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
            {r.name}
          </p>
          <p className="truncate text-[10px] text-slate-400">{r.company || r.email}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      value: (r) => r.status,
      render: (r) => <Badge tone={LEAD_STATUS_TONE[r.status] || 'neutral'}>{r.status}</Badge>,
    },
    { key: 'source', header: 'Source', value: (r) => r.source },
    { key: 'region', header: 'Region', value: (r) => r.region },
    {
      key: 'assignedToName',
      header: 'Owner',
      value: (r) => r.assignedToName || '',
      render: (r) => r.assignedToName || '—',
    },
    {
      key: 'estimatedValue',
      header: 'Est. value',
      value: (r) => r.estimatedValue,
      align: 'right',
      render: (r) => `$${formatNumber(r.estimatedValue)}`,
    },
    {
      key: 'createdAt',
      header: 'Created',
      value: (r) => r.createdAt,
      render: (r) => formatDate(r.createdAt),
    },
  ];

  type HandlerRow = ClientsResponse['handlers'][number];
  const handlerColumns: Array<TableColumn<HandlerRow>> = [
    { key: 'name', header: 'Employee', value: (r) => r.name },
    { key: 'assigned', header: 'Assigned', value: (r) => r.assigned, align: 'right' },
    { key: 'active', header: 'Active', value: (r) => r.active, align: 'right' },
    { key: 'completed', header: 'Won', value: (r) => r.completed, align: 'right' },
    { key: 'dropped', header: 'Lost', value: (r) => r.dropped, align: 'right' },
  ];

  const hasGrowth = (data?.growth || []).some((point) => point.new > 0 || point.deleted > 0);

  const clearFilters = () => {
    setStatus('');
    setSource('');
    setSearchInput('');
    setSearch('');
    setPage(1);
  };
  const filtersActive = Boolean(status || source || search);

  return (
    <div className="space-y-4">
      <AnalyticsPageHeader
        eyebrow="Client intelligence"
        title="Client analytics"
        subtitle="Lifecycle funnel, net growth, acquisition sources and per-handler ownership across the whole client book. Filters below apply to every number, chart and row on this page."
        actions={
          <>
            <DateRangeFilter />
            <GhostButton onClick={reload} aria-label="Refresh client analytics">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </GhostButton>
          </>
        }
      />

      <Panel>
        <div className="flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Status
            </span>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="mt-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="">All statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Source
            </span>
            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setPage(1);
              }}
              className="mt-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="">All sources</option>
              {(data?.sources || []).map((s) => (
                <option key={s.source} value={s.source}>
                  {s.source}
                </option>
              ))}
            </select>
          </label>

          <label className="block min-w-[200px] flex-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Search
            </span>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Name, email, company or phone…"
                className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-[11px] font-semibold text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              />
            </div>
          </label>

          {filtersActive && (
            <GhostButton onClick={clearFilters}>
              <Filter className="h-3 w-3" />
              Clear filters
            </GhostButton>
          )}
        </div>
      </Panel>

      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {loading || !data ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="space-y-4">
          <KpiGrid kpis={data.kpis} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
            <div className="xl:col-span-2">
              <ChartPanel
                title="Lifecycle funnel"
                subtitle="Where the client book sits right now"
                height={260}
                onRetry={reload}
                exportSpec={{
                  filename: `client-lifecycle-${data.range.from}-${data.range.to}.csv`,
                  columns: ['Stage', 'Clients', 'Share %', 'Step %'],
                  rows: data.lifecycle.map((s) => [s.status, s.count, s.sharePct, s.stepPct ?? '']),
                }}
              >
                {data.lifecycle.every((s) => s.count === 0) ? (
                  <EmptyState
                    title="No clients to distribute"
                    reason="There are no client records in the CRM right now."
                    compact
                  />
                ) : (
                  <div style={{ height: 260 }} className="min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.lifecycle}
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
                          {data.lifecycle.map((stage, i) => (
                            <Cell key={stage.status} fill={SERIES[i % SERIES.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartPanel>
            </div>

            <div className="xl:col-span-3">
              <ChartPanel
                title="Net client growth"
                subtitle={`New vs removed clients, ${data.range.granularity}ly`}
                height={260}
                onRetry={reload}
                empty={!hasGrowth ? 'No clients were created or removed inside the selected dates.' : null}
                legend={
                  <>
                    <LegendDot color={SEMANTIC.info} label="New" />
                    <LegendDot color={SEMANTIC.positive} label="Net" />
                  </>
                }
                exportSpec={{
                  filename: `client-growth-${data.range.from}-${data.range.to}.csv`,
                  columns: ['Period', 'New', 'Removed', 'Net'],
                  rows: data.growth.map((point) => [point.label, point.new, point.deleted, point.net]),
                }}
              >
                <div style={{ height: 260 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.growth} margin={{ top: 4, right: 4, left: -14, bottom: 0 }}>
                      <defs>
                        <linearGradient id="clNew" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={SEMANTIC.info} stopOpacity={0.3} />
                          <stop offset="100%" stopColor={SEMANTIC.info} stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="clNet" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={SEMANTIC.positive} stopOpacity={0.3} />
                          <stop offset="100%" stopColor={SEMANTIC.positive} stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1' }} />
                      <Area type="monotone" dataKey="new" name="New" stroke={SEMANTIC.info} strokeWidth={2} fill="url(#clNew)" dot={false} />
                      <Area type="monotone" dataKey="net" name="Net" stroke={SEMANTIC.positive} strokeWidth={2} fill="url(#clNet)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ChartPanel>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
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
                title="Ownership"
                subtitle="Client book per handler — click a row for their profile"
                icon={<Filter className="h-4 w-4" />}
              />
              <div className="mt-3">
                <DataTable
                  columns={handlerColumns}
                  rows={data.handlers}
                  onRowClick={(row) => onNavigate('analytics-employee', row.id)}
                  searchKeys={[(r) => r.name]}
                  searchPlaceholder="Search handler…"
                  emptyTitle="No assigned clients"
                  emptyReason="No client records are assigned to any staff member."
                />
              </div>
            </Panel>
          </div>

          <Panel>
            <SectionTitle
              title="Client records"
              subtitle={`Page ${data.rows.page} of ${Math.max(1, data.rows.totalPages)} · ${formatNumber(data.rows.total)} matching clients · click a row for the full profile`}
            />
            <div className="mt-3">
              <DataTable
                columns={clientColumns}
                rows={data.rows.items}
                onRowClick={(row) => onNavigate('analytics-client', row.id)}
                pageSize={data.rows.pageSize}
                emptyTitle="No clients match these filters"
                emptyReason="Widen the date range or clear the filters above."
              />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <GhostButton
                disabled={data.rows.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </GhostButton>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Page {data.rows.page} / {Math.max(1, data.rows.totalPages)}
              </span>
              <GhostButton
                disabled={data.rows.page >= data.rows.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </GhostButton>
            </div>
          </Panel>

          <p className="text-center text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            Filters are applied server-side: KPIs, charts, sources and the table all reflect
            the same filter set. Growth counts clients created or deleted in the period.
          </p>
        </div>
      )}
    </div>
  );
};
