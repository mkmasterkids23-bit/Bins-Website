import React, { useCallback, useEffect, useState } from 'react';
import {
  Sparkles,
  Clock,
  Building,
  MapPin,
  ArrowUpRight,
  TrendingUp,
  Inbox,
  CalendarCheck,
  Handshake,
  Award,
  XCircle,
  AlertCircle,
  DollarSign,
  Flame,
  Phone,
  Mail,
  CheckCircle,
  Activity,
  ArrowRight,
  Database,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { scopeMatches, subscribeDataChanged } from '../utils/liveSync';
import { EmployeeDashboardStats, LeadStatus } from '../types';

interface EmployeeDashboardProps {
  onNavigate: (view: string, leadId?: number) => void;
}

export const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ onNavigate }) => {
  const { user, authFetch } = useAuth();
  const [stats, setStats] = useState<EmployeeDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const res = await authFetch('/api/dashboard/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      } else {
        throw new Error(`Dashboard request failed (${res.status})`);
      }
    } catch (err) {
      console.error('Failed to load employee stats:', err);
    } finally {
      setLoading(false);
    }
  }, [authFetch, user?.id]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) fetchStats();
      }),
    [fetchStats]
  );

  // New clients assigned from outside this tab (public form, sheets sync)
  // cannot fire a data-changed broadcast — poll and refresh on focus so the
  // Recent Updates feed stays current.
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchStats();
    }, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void fetchStats();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchStats]);

  const statusCards: Array<{
    status: LeadStatus;
    label: string;
    icon: any;
    color: string;
    bg: string;
    border: string;
  }> = [
    {
      status: 'New',
      label: 'New Leads',
      icon: Inbox,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
    },
    {
      status: 'Contacted',
      label: 'Contacted',
      icon: TrendingUp,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
    },
    {
      status: 'Demo Scheduled',
      label: 'Demo Scheduled',
      icon: CalendarCheck,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-100',
    },
    {
      status: 'Negotiation',
      label: 'Negotiation',
      icon: Handshake,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
      border: 'border-indigo-100',
    },
    {
      status: 'Closed Won',
      label: 'Closed Won',
      icon: Award,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
    },
    {
      status: 'Closed Lost',
      label: 'Closed Lost',
      icon: XCircle,
      color: 'text-slate-500',
      bg: 'bg-slate-100',
      border: 'border-slate-200',
    },
  ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const myPipelineValue = stats?.myPipelineValue || 0;
  const highPriorityCount = stats?.highPriorityCount || 0;
  const totalAssigned = stats?.totalAssigned || 0;

  return (
    <div className="space-y-6">
      {/* Welcome Bar with Rep Credentials & Quick Nav */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back, {user?.name}
            </h1>
            <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
              Sales Representative
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Assigned pipeline metrics, daily outreach targets, and territory leads.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('client-database')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            title="Open comprehensive Client Database"
          >
            <Database className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Client Database</span>
          </button>
          <button
            onClick={() => onNavigate('leads')}
            id="emp-view-all-leads-btn"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            <span>Open Kanban Board</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Rep Key Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('leads')}
          className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">My Pipeline Value</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              ${myPipelineValue.toLocaleString()}
            </span>
            <span className="rounded bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              Active Value
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">Total potential revenue from your assigned leads</p>
        </div>

        <div
          onClick={() => onNavigate('leads')}
          className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Assigned Inbound Leads</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Inbox className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{totalAssigned}</span>
            <span className="rounded bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
              My Territory
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">Exclusively accessible under your account login</p>
        </div>

        <div
          onClick={() => onNavigate('leads')}
          className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">High Priority Accounts</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{highPriorityCount}</span>
            <span className="rounded bg-rose-50 dark:bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
              Urgent Follow-up
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">Key enterprise accounts needing fast outreach</p>
        </div>
      </div>

      {/* Row of Stage Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {statusCards.map((item) => {
          const count = stats?.statusCounts?.[item.status] || 0;
          const Icon = item.icon;
          return (
            <div
              key={item.status}
              onClick={() => onNavigate('leads')}
              className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</span>
                <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.bg}`}>
                  <Icon className={`h-4 w-4 ${item.color}`} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {count}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid: Recently Assigned Leads + Recent Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recently Assigned Leads Section (2 Cols) */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">My Assigned Territory Leads</h2>
            </div>
            <button
              onClick={() => onNavigate('leads')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800"
            >
              View All ({totalAssigned}) →
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {!stats?.recentlyAssigned || stats.recentlyAssigned.length === 0 ? (
              <div className="py-12 text-center">
                <Inbox className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">No leads assigned yet</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  New leads routed to your territory will appear here automatically.
                </p>
              </div>
            ) : (
              stats.recentlyAssigned.map((lead) => (
                <div
                  key={lead.id}
                  onClick={() => onNavigate('lead-detail', lead.id)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/10 font-bold text-indigo-700 dark:text-indigo-300 text-xs">
                      {lead.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400">
                          {lead.name}
                        </span>
                        {lead.priority === 'High' && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-rose-50 dark:bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                            <Flame className="h-3 w-3 text-rose-500 dark:text-rose-400" />
                            High Priority
                          </span>
                        )}
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                          {lead.region}
                        </span>
                        {lead.estimated_value ? (
                          <span className="rounded bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            ${lead.estimated_value.toLocaleString()}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        {lead.company && (
                          <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                            <Building className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                            {lead.company}
                          </span>
                        )}
                        {lead.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                            {lead.phone}
                          </span>
                        )}
                        <span>{new Date(lead.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        lead.status === 'New'
                          ? 'bg-blue-50 text-blue-700'
                          : lead.status === 'Contacted'
                          ? 'bg-amber-50 text-amber-700'
                          : lead.status === 'Demo Scheduled'
                          ? 'bg-purple-50 text-purple-700'
                          : lead.status === 'Negotiation'
                          ? 'bg-indigo-50 text-indigo-700'
                          : lead.status === 'Closed Won'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {lead.status}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Lead Activity Feed (1 Col) */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Updates</h2>
            </div>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">My Territory</span>
          </div>

          <div className="mt-4 space-y-3">
            {!stats?.recentActivity || stats.recentActivity.length === 0 ? (
              <p className="text-center py-8 text-xs text-slate-400 dark:text-slate-500">No recent notes or actions.</p>
            ) : (
              stats.recentActivity.map((act) => (
                <div
                  key={act.id}
                  onClick={() => onNavigate('lead-detail', act.lead_id)}
                  className="rounded-lg p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors border border-slate-100 dark:border-slate-800/60"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {act.lead_name}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">{act.note}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
