import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Globe,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Lead, User } from '../types';

interface ReportFilters {
  from: string;
  to: string;
  employeeId: string;
  clientId: string;
  status: string;
  priority: string;
}

export const ReportsPage: React.FC = () => {
  const { authFetch } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ReportFilters>({
    from: '',
    to: '',
    employeeId: '',
    clientId: '',
    status: '',
    priority: '',
  });
  const [employees, setEmployees] = useState<User[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [clientOptions, setClientOptions] = useState<Lead[]>([]);
  const [selectedClient, setSelectedClient] = useState<Lead | null>(null);
  const [clientSearchError, setClientSearchError] = useState<string | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const loadEmployees = async () => {
      try {
        const res = await authFetch('/api/users');
        if (!res.ok) throw new Error('Unable to load employee filter options.');
        const json = await res.json();
        if (active) setEmployees(json.users || []);
      } catch (err) {
        console.error('Failed to load report employee options:', err);
        if (active) {
          setOptionsError(err instanceof Error ? err.message : 'Unable to load employees.');
        }
      }
    };
    void loadEmployees();
    return () => {
      active = false;
    };
  }, [authFetch]);

  useEffect(() => {
    const query = clientSearch.trim();
    if (query.length < 2 || (selectedClient && query === selectedClient.name)) {
      setClientOptions([]);
      setClientSearchError(null);
      return;
    }

    let active = true;
    const timeout = window.setTimeout(async () => {
      try {
        const res = await authFetch(`/api/leads?search=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error('Unable to search clients for this report.');
        const json = await res.json();
        if (active) setClientOptions(json.leads || []);
      } catch (err) {
        console.error('Failed to search report clients:', err);
        if (active) {
          setClientOptions([]);
          setClientSearchError(err instanceof Error ? err.message : 'Unable to search clients.');
        }
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [authFetch, clientSearch, selectedClient]);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (typeof value === 'string' && value) params.set(key, value);
        });
        const query = params.toString();
        const res = await authFetch(`/api/reports/analytics${query ? `?${query}` : ''}`);
        if (!res.ok) {
          const response = await res.json().catch(() => ({}));
          throw new Error(response.error || 'Unable to load report data.');
        }
        const json = await res.json();
        if (active) setData(json);
      } catch (err) {
        console.error('Failed to load reports:', err);
        if (active) setError(err instanceof Error ? err.message : 'Unable to load report data.');
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [authFetch, filters, refreshKey]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-5 text-sm text-rose-800 dark:text-rose-200">
        <p className="font-semibold">Reports could not be loaded.</p>
        <p className="mt-1 text-xs">{error || 'No report data was returned.'}</p>
        <button
          type="button"
          onClick={() => setRefreshKey((value) => value + 1)}
          className="mt-3 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
        >
          Retry
        </button>
      </div>
    );
  }

  const stages = data.stageBreakdown || [];
  const sources = data.sourceBreakdown || [];
  const reps = data.repPerformance || [];
  const updateFilter = (key: keyof ReportFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };
  const clearFilters = () => {
    setFilters({ from: '', to: '', employeeId: '', clientId: '', status: '', priority: '' });
    setSelectedClient(null);
    setClientSearch('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Reports & Analytics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Sales pipeline performance, acquisition channels, and conversion velocity.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Report filters</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Results refresh automatically when a filter changes.
            </p>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            disabled={!Object.values(filters).some(Boolean)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-3 w-3" /> Clear filters
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            From
            <input
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => updateFilter('from', event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-normal text-slate-800 dark:text-slate-100 focus:border-indigo-400 focus:outline-none"
            />
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            To
            <input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => updateFilter('to', event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-normal text-slate-800 dark:text-slate-100 focus:border-indigo-400 focus:outline-none"
            />
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Employee
            <select
              value={filters.employeeId}
              onChange={(event) => updateFilter('employeeId', event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-normal text-slate-800 dark:text-slate-100 focus:border-indigo-400 focus:outline-none"
            >
              <option value="">All employees</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          </label>
          <div className="relative text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Client
            <input
              value={clientSearch}
              onChange={(event) => {
                setClientSearch(event.target.value);
                setSelectedClient(null);
                updateFilter('clientId', '');
              }}
              placeholder="Search client name..."
              aria-label="Search clients for report filter"
              className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-normal text-slate-800 dark:text-slate-100 focus:border-indigo-400 focus:outline-none"
            />
            {selectedClient && (
              <button
                type="button"
                onClick={() => {
                  setSelectedClient(null);
                  setClientSearch('');
                  updateFilter('clientId', '');
                }}
                className="absolute right-2 top-[31px] text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="Clear selected client"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {clientOptions.length > 0 && (
              <div className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-lg">
                {clientOptions.map((client) => (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      setSelectedClient(client);
                      setClientSearch(client.name);
                      setClientOptions([]);
                      updateFilter('clientId', String(client.id));
                    }}
                    className="block w-full px-3 py-2 text-left hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                  >
                    <span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {client.name}
                    </span>
                    <span className="block truncate text-[10px] font-normal text-slate-500 dark:text-slate-400">
                      {client.company || client.email}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {clientSearch.trim().length >= 2 && !selectedClient && clientOptions.length === 0 && (
              <p className="mt-1 text-[10px] font-normal text-slate-400 dark:text-slate-500">
                {clientSearchError || 'No matching clients found.'}
              </p>
            )}
          </div>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Status
            <select
              value={filters.status}
              onChange={(event) => updateFilter('status', event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-normal text-slate-800 dark:text-slate-100 focus:border-indigo-400 focus:outline-none"
            >
              <option value="">All statuses</option>
              {['New', 'Contacted', 'Demo Scheduled', 'Negotiation', 'Closed Won', 'Closed Lost'].map(
                (status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                )
              )}
            </select>
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Priority
            <select
              value={filters.priority}
              onChange={(event) => updateFilter('priority', event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-normal text-slate-800 dark:text-slate-100 focus:border-indigo-400 focus:outline-none"
            >
              <option value="">All priorities</option>
              {['High', 'Medium', 'Low'].map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </label>
        </div>
        {optionsError && (
          <p className="mt-3 text-[11px] text-amber-700 dark:text-amber-300" role="status">
            {optionsError}
          </p>
        )}
        {error && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setRefreshKey((value) => value + 1)}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}
        {loading && data && (
          <p className="mt-3 text-[11px] text-indigo-600 dark:text-indigo-400" role="status">
            Updating report...
          </p>
        )}
      </section>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Pipeline Total</span>
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            ${Number(data.totalPipelineValue || 0).toLocaleString()}
          </p>
          <span className="text-xs text-slate-400 dark:text-slate-500 mt-1 block">
            Across {data.totalLeads} total records
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Closed Revenue</span>
          <p className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 mt-1">
            ${Number(data.wonPipelineValue || 0).toLocaleString()}
          </p>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1 block">
            {data.wonDeals} deals won
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Win Rate</span>
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            {data.conversionRate}%
          </p>
          <span className="text-xs text-slate-400 dark:text-slate-500 mt-1 block">
            {data.wonDeals} won / {data.lostDeals} lost
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Tasks Completed</span>
          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            {data.tasks?.completed || 0}
          </p>
          <span className="text-xs text-slate-400 dark:text-slate-500 mt-1 block">
            {data.tasks?.pending || 0} tasks pending
          </span>
        </div>
      </div>

      {/* Two Column Section: Pipeline by Stage & Lead Acquisition Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Value by Stage */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Pipeline by Stage</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Deal volume and dollar value distribution</p>
            </div>
            <BarChart3 className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>

          <div className="space-y-4">
            {stages.map((stg: any) => {
              const maxVal = Math.max(...stages.map((s: any) => s.value || 1));
              const pct = maxVal > 0 ? Math.round(((stg.value || 0) / maxVal) * 100) : 0;

              return (
                <div key={stg.stage} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{stg.stage}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        ${Number(stg.value || 0).toLocaleString()}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500">({stg.count} deals)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lead Acquisition by Source (Website Form vs Google Sheets vs Inbound) */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Acquisition Channels</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Website inquiries vs. Google Sheets sync</p>
            </div>
            <Globe className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>

          <div className="space-y-4">
            {sources.map((src: any) => {
              const maxVal = Math.max(...sources.map((s: any) => s.count || 1));
              const pct = maxVal > 0 ? Math.round(((src.count || 0) / maxVal) * 100) : 0;

              return (
                <div key={src.source} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      {src.source.includes('Sheets') ? (
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      )}
                      <span>{src.source}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{src.count} leads</span>
                      <span className="text-slate-400 dark:text-slate-500">
                        (${Number(src.value || 0).toLocaleString()})
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        src.source.includes('Sheets') ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rep Performance Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">Sales Team Performance</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Pipeline ownership and closed won deals by rep</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/60 text-slate-500 dark:text-slate-400">
                <th className="pb-2 font-semibold">Representative</th>
                <th className="pb-2 font-semibold">Total Leads</th>
                <th className="pb-2 font-semibold">Deals Won</th>
                <th className="pb-2 font-semibold">Pipeline Volume ($)</th>
                <th className="pb-2 font-semibold text-right">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {reps.map((rep: any) => (
                <tr key={rep.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 font-semibold text-slate-900 dark:text-white">{rep.name}</td>
                  <td className="py-3 text-slate-600 dark:text-slate-300">{rep.total_leads} leads</td>
                  <td className="py-3 font-semibold text-emerald-600 dark:text-emerald-400">{rep.won_leads} won</td>
                  <td className="py-3 font-semibold text-slate-900 dark:text-white">
                    ${Number(rep.total_value || 0).toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
