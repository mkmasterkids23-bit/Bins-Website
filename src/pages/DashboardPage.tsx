import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  Users,
  Briefcase,
  CheckSquare,
  ArrowRight,
  Plus,
  RefreshCw,
  Globe,
  FileSpreadsheet,
  Zap,
  Clock,
  Building,
  CheckCircle2,
  Calendar,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  FileText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Lead } from '../types';

interface DashboardPageProps {
  onNavigate: (view: string, leadId?: number) => void;
}

interface ActivityItem {
  id: number;
  lead_id: number;
  author_name: string;
  lead_name: string;
  note: string;
  created_at: string;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user, authFetch } = useAuth();
  const [metrics, setMetrics] = useState<any>({
    totalLeads: 0,
    activeDeals: 0,
    wonDeals: 0,
    totalPipelineValue: 0,
    conversionRate: 0,
    stageBreakdown: [],
  });
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch analytics
      const analyticsRes = await authFetch('/api/reports/analytics');
      if (analyticsRes.ok) {
        const data = await analyticsRes.json();
        setMetrics(data);
      }

      // Fetch recent leads
      const leadsRes = await authFetch('/api/leads?limit=5');
      if (leadsRes.ok) {
        const leadsData = await leadsRes.json();
        setRecentLeads(leadsData.leads ? leadsData.leads.slice(0, 5) : []);
      }

      // Fetch recent activity log
      const actRes = await authFetch('/api/activity-log?limit=8');
      if (actRes.ok) {
        const actData = await actRes.json();
        setRecentActivities(actData.activities || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleSyncSheets = async () => {
    try {
      setSyncing(true);
      const res = await authFetch('/api/integrations/google-sheets/sync', {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        showToast(
          data.newLeadsCreated > 0
            ? `Synced ${data.newLeadsCreated} new lead(s) from Google Sheets with automated follow-ups!`
            : 'Google Sheets sync verified: All rows up to date in CRM.'
        );
        loadDashboardData();
      } else {
        showToast('Google Sheets sync check finished.');
      }
    } catch (err) {
      showToast('Error synchronizing Google Sheets.');
    } finally {
      setSyncing(false);
    }
  };

  const stages = [
    { key: 'New', label: 'New Inquiries', color: 'bg-blue-500' },
    { key: 'Contacted', label: 'Contacted', color: 'bg-amber-500' },
    { key: 'Demo Scheduled', label: 'Demo Scheduled', color: 'bg-purple-500' },
    { key: 'Negotiation', label: 'Negotiation', color: 'bg-indigo-500' },
    { key: 'Closed Won', label: 'Closed Won', color: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* Header & Quick Minimal Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Welcome back, {user?.name}. Here is your sales pipeline overview.
          </p>
        </div>

        {/* Clean, minimal actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('public-form')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
            title="Open Client Details Intake Form"
            id="dashboard-client-form-btn"
          >
            <FileText className="h-3.5 w-3.5 text-indigo-600" />
            <span>Client Form</span>
          </button>

          <button
            onClick={handleSyncSheets}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-emerald-600 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Sheets'}</span>
          </button>

          <button
            onClick={() => onNavigate('leads')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Lead</span>
          </button>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Leads */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Leads</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {metrics.totalLeads || 0}
            </span>
            <span className="text-xs font-medium text-emerald-600">Inbound</span>
          </div>
        </div>

        {/* Active Deals */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Deals</span>
            <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
              <Briefcase className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {metrics.activeDeals || 0}
            </span>
            <span className="text-xs font-medium text-slate-500">in pipeline</span>
          </div>
        </div>

        {/* Total Pipeline Value */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pipeline Value</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              ${Number(metrics.totalPipelineValue || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Win Rate</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {metrics.conversionRate || 0}%
            </span>
            <span className="text-xs font-medium text-emerald-600">{metrics.wonDeals || 0} won</span>
          </div>
        </div>

        {/* Open Tasks */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Open Tasks</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
              <CheckSquare className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {metrics.tasks?.pending || 0}
            </span>
            <span className="text-xs font-medium text-slate-500">due soon</span>
          </div>
        </div>
      </div>

      {/* Simple Pipeline (Required) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Simple Sales Pipeline</h2>
            <p className="text-xs text-slate-500">
              Distribution of active deals and stage progression
            </p>
          </div>
          <button
            onClick={() => onNavigate('deals')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <span>Open Kanban Deals</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Visual Pipeline Funnel / Stage Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {stages.map((stage) => {
            const found = (metrics.stageBreakdown || []).find((s: any) => s.stage === stage.key);
            const count = found?.count || 0;
            const value = found?.value || 0;
            const percentage = metrics.totalLeads > 0 ? Math.round((count / metrics.totalLeads) * 100) : 0;

            return (
              <div
                key={stage.key}
                onClick={() => onNavigate('deals')}
                className="cursor-pointer rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 transition-all hover:border-slate-300 hover:bg-white hover:shadow-xs group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 group-hover:text-indigo-600 transition-colors">
                    {stage.label}
                  </span>
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                    {count}
                  </span>
                </div>

                <p className="mt-2 text-base font-bold text-slate-900">
                  ${Number(value).toLocaleString()}
                </p>

                {/* Progress bar */}
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full ${stage.color} rounded-full transition-all`}
                    style={{ width: `${Math.min(100, Math.max(8, percentage))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Grid: Recent Inbound Leads & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Leads (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Leads</h2>
              <p className="text-xs text-slate-500">Inbound inquiries & synced prospects</p>
            </div>
            <button
              onClick={() => onNavigate('leads')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              View all table
            </button>
          </div>

          {recentLeads.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No leads yet. Create your first lead or sync from Google Sheets.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLeads.map((ld) => (
                <div
                  key={ld.id}
                  onClick={() => onNavigate('lead-detail', ld.id)}
                  className="py-3 flex items-center justify-between cursor-pointer hover:bg-slate-50/80 rounded-lg px-2 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
                      {ld.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {ld.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{ld.company || 'Private Client'}</span>
                        <span>•</span>
                        <span className="text-slate-400">{ld.source || 'Website Form'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-800">
                      ${Number(ld.estimated_value || 0).toLocaleString()}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        ld.status === 'Closed Won'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : ld.status === 'Negotiation'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : ld.status === 'Demo Scheduled'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : ld.status === 'Contacted'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {ld.status}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities Feed (5 cols) (Required) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Recent Activities</h2>
                <p className="text-xs text-slate-500">Timeline of updates and automations</p>
              </div>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <Zap className="h-3 w-3" />
                <span>Auto-logged</span>
              </span>
            </div>

            {recentActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No recent activity logged yet.
              </div>
            ) : (
              <div className="space-y-3.5">
                {recentActivities.slice(0, 5).map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5 text-xs">
                    <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500 ring-4 ring-indigo-50" />
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-800 leading-relaxed font-normal">
                        {act.note}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                        <span>{act.author_name || 'System Automation'}</span>
                        <span>•</span>
                        <span>
                          {act.created_at
                            ? new Date(act.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Just now'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Integration & Automation Strip */}
          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Automations Active (5 rules)</span>
            </span>
            <button
              onClick={() => onNavigate('settings')}
              className="font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Settings & Integrations →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
