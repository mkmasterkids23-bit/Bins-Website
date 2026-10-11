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
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { scopeMatches, subscribeDataChanged } from '../utils/liveSync';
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
  // The dashboard is deliberately charts-and-cards only: no leads list/table.
  // Lead-level detail lives in the Leads menu.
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

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) loadDashboardData();
      }),
    [authFetch]
  );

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

  // Chart-ready view of the stage breakdown returned by /api/reports/analytics.
  // `hex` is duplicated from the Tailwind classes above because SVG fills
  // (recharts <Cell>) cannot use className.
  const STAGE_HEX: Record<string, string> = {
    New: '#3b82f6',
    Contacted: '#f59e0b',
    'Demo Scheduled': '#a855f7',
    Negotiation: '#6366f1',
    'Closed Won': '#10b981',
  };

  const stageChartData = stages
    .map((stage) => {
      const found = (metrics.stageBreakdown || []).find((s: any) => s.stage === stage.key);
      return {
        stage: stage.key,
        label: stage.label,
        value: Number(found?.value || 0),
        count: Number(found?.count || 0),
        hex: STAGE_HEX[stage.key] || '#64748b',
      };
    })
    .filter((s) => s.count > 0 || s.value > 0);

  // Donut data: the split between open pipeline and won revenue.
  // The endpoint names the won total `wonPipelineValue`.
  const statusChartData = [
    {
      name: 'Open Pipeline',
      value: Math.max(
        0,
        Number(metrics.totalPipelineValue || 0) - Number(metrics.wonPipelineValue || 0)
      ),
      hex: '#6366f1',
    },
    { name: 'Closed Won', value: Number(metrics.wonPipelineValue || 0), hex: '#10b981' },
  ].filter((s) => s.value > 0);

  // Donut palette for the lead-source chart.
  const SOURCE_COLORS = [
    '#6366f1',
    '#10b981',
    '#f59e0b',
    '#3b82f6',
    '#a855f7',
    '#ef4444',
    '#14b8a6',
    '#f97316',
  ];

  const sourceChartData = (metrics.sourceBreakdown || [])
    .filter((s: any) => Number(s.count) > 0)
    .sort((a: any, b: any) => Number(b.count) - Number(a.count));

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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Welcome back, {user?.name}. Here is your sales pipeline overview.
          </p>
        </div>

        {/* Clean, minimal actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('public-form')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
            title="Open Client Details Intake Form"
            id="dashboard-client-form-btn"
          >
            <FileText className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Client Form</span>
          </button>

          <button
            onClick={handleSyncSheets}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 ${syncing ? 'animate-spin' : ''}`} />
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
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Leads</span>
            <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {metrics.totalLeads || 0}
            </span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Inbound</span>
          </div>
        </div>

        {/* Active Deals */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Deals</span>
            <span className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Briefcase className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {metrics.activeDeals || 0}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">in pipeline</span>
          </div>
        </div>

        {/* Total Pipeline Value */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Pipeline Value</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              ${Number(metrics.totalPipelineValue || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Win Rate</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {metrics.conversionRate || 0}%
            </span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{metrics.wonDeals || 0} won</span>
          </div>
        </div>

        {/* Open Tasks */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Tasks</span>
            <span className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <CheckSquare className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {metrics.tasks?.pending || 0}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">due soon</span>
          </div>
        </div>
      </div>

      {/* Simple Pipeline (Required) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Simple Sales Pipeline</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Distribution of active deals and stage progression
            </p>
          </div>
          <button
            onClick={() => onNavigate('deals')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800"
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
                className="cursor-pointer rounded-lg border border-slate-100 dark:border-slate-800/60 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 transition-all hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xs group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 transition-colors">
                    {stage.label}
                  </span>
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                    {count}
                  </span>
                </div>

                <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                  ${Number(value).toLocaleString()}
                </p>

                {/* Progress bar */}
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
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

      {/* Lead source distribution — donut chart (full width) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Lead Source Distribution</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Where your pipeline is coming from</p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
            {sourceChartData.length} sources
          </span>
        </div>

        {sourceChartData.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400 dark:text-slate-500">
            No source data yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={sourceChartData}
                dataKey="count"
                nameKey="source"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={2}
                label={({ name, percent }: any) =>
                  `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                labelLine={false}
                style={{ fontSize: 10, fill: '#475569' }}
              >
                {sourceChartData.map((entry: any, i: number) => (
                  <Cell key={`src-${i}`} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Two Column Grid: Charts & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pipeline value by stage — bar chart (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Pipeline Value by Stage</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Deal value distribution across the funnel</p>
            </div>
            <button
              onClick={() => onNavigate('deals')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800"
            >
              View deals
            </button>
          </div>

          {stageChartData.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 dark:text-slate-500">
              No pipeline data yet. Add deals to see the breakdown.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={stageChartData} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: any) => [`$${Number(value).toLocaleString()}`, 'Value']}
                  contentStyle={{
                    fontSize: 11,
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {stageChartData.map((entry: any, i: number) => (
                    <Cell key={`cell-${i}`} fill={entry.hex} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Activities Feed (5 cols) (Required) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Activities</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Timeline of updates and automations</p>
              </div>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">
                <Zap className="h-3 w-3" />
                <span>Auto-logged</span>
              </span>
            </div>

            {recentActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                No recent activity logged yet.
              </div>
            ) : (
              <div className="space-y-3.5">
                {recentActivities.slice(0, 5).map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5 text-xs">
                    <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500 ring-4 ring-indigo-50" />
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-800 dark:text-slate-100 leading-relaxed font-normal">
                        {act.note}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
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
          <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Automations Active (5 rules)</span>
            </span>
            <button
              onClick={() => onNavigate('settings')}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800"
            >
              Settings & Integrations →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
