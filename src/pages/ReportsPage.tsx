import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Users,
  Briefcase,
  CheckCircle2,
  Calendar,
  Globe,
  FileSpreadsheet,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ReportsPage: React.FC = () => {
  const { authFetch } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/reports/analytics');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const stages = data.stageBreakdown || [];
  const sources = data.sourceBreakdown || [];
  const reps = data.repPerformance || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reports & Analytics</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Sales pipeline performance, acquisition channels, and conversion velocity.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Pipeline Total</span>
          <p className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            ${Number(data.totalPipelineValue || 0).toLocaleString()}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">
            Across {data.totalLeads} total records
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Closed Revenue</span>
          <p className="text-2xl font-bold tracking-tight text-emerald-600 mt-1">
            ${Number(data.wonPipelineValue || 0).toLocaleString()}
          </p>
          <span className="text-xs text-emerald-600 font-medium mt-1 block">
            {data.wonDeals} deals won
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Win Rate</span>
          <p className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            {data.conversionRate}%
          </p>
          <span className="text-xs text-slate-400 mt-1 block">
            {data.wonDeals} won / {data.lostDeals} lost
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Tasks Completed</span>
          <p className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            {data.tasks?.completed || 0}
          </p>
          <span className="text-xs text-slate-400 mt-1 block">
            {data.tasks?.pending || 0} tasks pending
          </span>
        </div>
      </div>

      {/* Two Column Section: Pipeline by Stage & Lead Acquisition Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Value by Stage */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Pipeline by Stage</h3>
              <p className="text-xs text-slate-500">Deal volume and dollar value distribution</p>
            </div>
            <BarChart3 className="h-4 w-4 text-slate-400" />
          </div>

          <div className="space-y-4">
            {stages.map((stg: any) => {
              const maxVal = Math.max(...stages.map((s: any) => s.value || 1));
              const pct = maxVal > 0 ? Math.round(((stg.value || 0) / maxVal) * 100) : 0;

              return (
                <div key={stg.stage} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{stg.stage}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        ${Number(stg.value || 0).toLocaleString()}
                      </span>
                      <span className="text-slate-400">({stg.count} deals)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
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
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Acquisition Channels</h3>
              <p className="text-xs text-slate-500">Website inquiries vs. Google Sheets sync</p>
            </div>
            <Globe className="h-4 w-4 text-slate-400" />
          </div>

          <div className="space-y-4">
            {sources.map((src: any) => {
              const maxVal = Math.max(...sources.map((s: any) => s.count || 1));
              const pct = maxVal > 0 ? Math.round(((src.count || 0) / maxVal) * 100) : 0;

              return (
                <div key={src.source} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      {src.source.includes('Sheets') ? (
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-blue-600" />
                      )}
                      <span>{src.source}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{src.count} leads</span>
                      <span className="text-slate-400">
                        (${Number(src.value || 0).toLocaleString()})
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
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
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900 mb-1">Sales Team Performance</h3>
        <p className="text-xs text-slate-500 mb-4">Pipeline ownership and closed won deals by rep</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="pb-2 font-semibold">Representative</th>
                <th className="pb-2 font-semibold">Total Leads</th>
                <th className="pb-2 font-semibold">Deals Won</th>
                <th className="pb-2 font-semibold">Pipeline Volume ($)</th>
                <th className="pb-2 font-semibold text-right">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reps.map((rep: any) => (
                <tr key={rep.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 font-semibold text-slate-900">{rep.name}</td>
                  <td className="py-3 text-slate-600">{rep.total_leads} leads</td>
                  <td className="py-3 font-semibold text-emerald-600">{rep.won_leads} won</td>
                  <td className="py-3 font-semibold text-slate-900">
                    ${Number(rep.total_value || 0).toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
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
