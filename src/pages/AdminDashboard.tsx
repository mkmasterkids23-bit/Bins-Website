import React, { useEffect, useState } from 'react';
import {
  Users,
  AlertTriangle,
  Mail,
  CheckCircle,
  Briefcase,
  Layers,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Percent,
  MapPin,
  Clock,
  Sparkles,
  ExternalLink,
  Activity,
  Database,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AdminDashboardStats, LeadStatus } from '../types';

interface AdminDashboardProps {
  onNavigate: (view: string, leadId?: number, filterEmployeeId?: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await authFetch('/api/dashboard/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const statusOrder: Array<{ status: LeadStatus; label: string; color: string; bg: string }> = [
    { status: 'New', label: 'New', color: 'bg-blue-500', bg: 'text-blue-700 bg-blue-50' },
    { status: 'Contacted', label: 'Contacted', color: 'bg-amber-500', bg: 'text-amber-700 bg-amber-50' },
    { status: 'Demo Scheduled', label: 'Demo Scheduled', color: 'bg-purple-500', bg: 'text-purple-700 bg-purple-50' },
    { status: 'Negotiation', label: 'Negotiation', color: 'bg-indigo-500', bg: 'text-indigo-700 bg-indigo-50' },
    { status: 'Closed Won', label: 'Closed Won', color: 'bg-emerald-500', bg: 'text-emerald-700 bg-emerald-50' },
    { status: 'Closed Lost', label: 'Closed Lost', color: 'bg-slate-400', bg: 'text-slate-700 bg-slate-100' },
  ];

  const totalLeads = stats?.totalLeads || 0;
  const unassignedCount = stats?.unassignedLeads || 0;
  const totalPipelineValue = stats?.totalPipelineValue || 0;
  const wonRevenue = stats?.wonRevenue || 0;
  const avgDealSize = stats?.avgDealSize || 0;
  const winRate = stats?.winRate || 0;

  return (
    <div className="space-y-6">
      {/* Top Banner / Summary with Quick Stats & Shortcuts */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Executive Pipeline Overview
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Routing Engine
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Real-time lead intake volume, automated assignment performance, and sales representative capacity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('client-database')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
            title="Open relational Client Database grid"
          >
            <Database className="h-3.5 w-3.5 text-indigo-600" />
            <span>Client Database</span>
          </button>
          <button
            onClick={() => onNavigate('rules')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            <span>Routing Rules</span>
          </button>
          <button
            onClick={() => onNavigate('leads')}
            id="admin-view-all-leads-btn"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            <span>View All Leads</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Financial & Pipeline Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Leads */}
        <div
          onClick={() => onNavigate('leads')}
          className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Pipeline Leads</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 group-hover:scale-105 transition-transform">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{totalLeads}</span>
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
              Inbound Total
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Captured across all web intake channels</p>
        </div>

        {/* Estimated Pipeline Value */}
        <div
          onClick={() => onNavigate('leads')}
          className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-300 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Estimated Pipeline Value</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 group-hover:scale-105 transition-transform">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              ${totalPipelineValue.toLocaleString()}
            </span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Active Deals
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Avg deal size: ${avgDealSize.toLocaleString()}
          </p>
        </div>

        {/* Unassigned Leads (Visually flagged if > 0 per PRD) */}
        <div
          onClick={() => onNavigate('leads', undefined, 'unassigned')}
          className={`cursor-pointer rounded-xl border p-5 shadow-xs transition-all ${
            unassignedCount > 0
              ? 'border-amber-300 bg-amber-50/50 hover:bg-amber-50 ring-1 ring-amber-200'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
          id="admin-unassigned-leads-card"
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${unassignedCount > 0 ? 'text-amber-800' : 'text-slate-500'}`}>
              Unassigned Leads
            </span>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                unassignedCount > 0 ? 'bg-amber-200 text-amber-800 animate-pulse' : 'bg-slate-100 text-slate-400'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-3xl font-bold ${
                unassignedCount > 0 ? 'text-amber-900' : 'text-slate-900'
              }`}
            >
              {unassignedCount}
            </span>
            {unassignedCount > 0 ? (
              <span className="text-xs font-semibold text-amber-700 bg-amber-100/80 px-1.5 py-0.5 rounded">
                Needs Assignment
              </span>
            ) : (
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                All Clean
              </span>
            )}
          </div>
          <p className={`mt-1 text-[11px] ${unassignedCount > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
            {unassignedCount > 0
              ? 'Click to filter and manually assign to a sales rep'
              : 'All inbound leads routed cleanly via territory rules'}
          </p>
        </div>

        {/* Win Rate & Marketing Workflows */}
        <div
          onClick={() => onNavigate('email-workflows')}
          className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Automated Drip Emails</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform">
              <Mail className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {stats?.totalEmailsSent || 0}
            </span>
            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
              Delivered
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Intake welcome & stage notifications sent</p>
        </div>
      </div>

      {/* Pipeline Stage Distribution & Team Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads by Status Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Pipeline Stage Distribution</h2>
              <p className="text-[11px] text-slate-500">Progress across all sales lifecycle stages</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {totalLeads} Total Leads
            </span>
          </div>

          {/* Proportional Stack Bar */}
          <div className="mt-5">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              {statusOrder.map((item) => {
                const count = stats?.statusCounts?.[item.status] || 0;
                const pct = totalLeads > 0 ? (count / totalLeads) * 100 : 0;
                if (pct === 0) return null;
                return (
                  <div
                    key={item.status}
                    className={`${item.color} transition-all`}
                    style={{ width: `${pct}%` }}
                    title={`${item.label}: ${count} (${pct.toFixed(0)}%)`}
                  />
                );
              })}
            </div>
          </div>

          {/* Stage Cards */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {statusOrder.map((item) => {
              const count = stats?.statusCounts?.[item.status] || 0;
              const pct = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
              return (
                <div
                  key={item.status}
                  onClick={() => onNavigate('leads')}
                  className="rounded-lg border border-slate-100 p-3 hover:border-slate-300 hover:bg-slate-50/50 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                    <span className="text-xs font-medium text-slate-600 truncate">{item.label}</span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-xl font-bold text-slate-900">{count}</span>
                    <span className="text-xs text-slate-400 font-medium">{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Leads by Employee Breakdown with Deal Values */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Sales Representative Capacity</h2>
              <p className="text-[11px] text-slate-500">Assigned volume and active pipeline per representative</p>
            </div>
            <button
              onClick={() => onNavigate('employees')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Manage Team →
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {stats?.employeeBreakdown?.map((emp) => {
              const count = emp.lead_count;
              const maxLeadCount = Math.max(
                ...stats.employeeBreakdown.map((e) => e.lead_count),
                1
              );
              const barWidth = Math.round((count / maxLeadCount) * 100);
              const pipelineVal = emp.pipeline_value || 0;

              return (
                <div
                  key={emp.id}
                  onClick={() => onNavigate('leads', undefined, String(emp.id))}
                  className="space-y-1.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700">
                        {emp.name.charAt(0)}
                      </span>
                      <span className="font-semibold text-slate-900">{emp.name}</span>
                      <span className="text-slate-400 font-mono text-[11px]">({emp.email})</span>
                    </div>
                    <div className="flex items-center gap-2 text-right">
                      <span className="font-bold text-slate-800">{count} leads</span>
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        ${pipelineVal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${Math.max(barWidth, 8)}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {/* Unassigned row */}
            {unassignedCount > 0 && (
              <div
                onClick={() => onNavigate('leads', undefined, 'unassigned')}
                className="space-y-1.5 p-2 rounded-lg bg-amber-50/50 hover:bg-amber-100/50 cursor-pointer transition-colors border border-amber-200"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <span className="font-semibold text-amber-800">Unassigned Pool</span>
                  </div>
                  <span className="font-bold text-amber-900">{unassignedCount} leads awaiting rep</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-amber-100">
                  <div
                    className="rounded-full bg-amber-500 transition-all"
                    style={{
                      width: `${Math.max((unassignedCount / totalLeads) * 100, 10)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Regional Territory Breakdown & Live Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Territory Breakdown Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-900">Regional Territory Performance</h2>
            </div>
            <span className="text-xs text-slate-400">Automated routing coverage</span>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {stats?.regionBreakdown?.map((reg) => (
              <div key={reg.region} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 font-bold text-slate-700 text-xs">
                    {reg.region.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{reg.region} Region</span>
                      {reg.active_rep_name ? (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                          Rep: {reg.active_rep_name}
                        </span>
                      ) : (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                          No Active Rule
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {reg.lead_count} inbound leads recorded
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-slate-900">
                    ${(reg.total_value || 0).toLocaleString()}
                  </span>
                  <p className="text-[10px] text-slate-400">territory value</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Activity Stream */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-900">Live CRM Activity Feed</h2>
            </div>
            <span className="text-xs text-slate-400">Real-time audit log</span>
          </div>

          <div className="mt-4 space-y-3">
            {!stats?.recentActivity || stats.recentActivity.length === 0 ? (
              <p className="text-center py-8 text-xs text-slate-400">No activity recorded yet.</p>
            ) : (
              stats.recentActivity.map((act) => (
                <div
                  key={act.id}
                  onClick={() => onNavigate('lead-detail', act.lead_id)}
                  className="flex items-start gap-3 rounded-lg p-2 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                    {act.author_name ? act.author_name.charAt(0) : 'S'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {act.lead_name} {act.lead_company ? `(${act.lead_company})` : ''}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-1">{act.note}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
