import React, { useState, useEffect } from 'react';
import {
  Zap,
  Clock,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Calendar,
  DollarSign,
  TrendingUp,
  User,
  Building,
  ArrowRight,
  Phone,
  Mail,
  ChevronRight,
  RefreshCw,
  Sparkles,
  Plus,
  ShieldAlert,
  Award,
  Filter,
  Check,
  FileText,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StandupBriefing, SpeedLogPayload, LeadStatus, Lead } from '../types';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import { scopeMatches, subscribeDataChanged } from '../utils/liveSync';

interface CompanyStandupPageProps {
  onNavigate: (view: string, leadId?: number) => void;
}

export const CompanyStandupPage: React.FC<CompanyStandupPageProps> = ({ onNavigate }) => {
  const { user, authFetch } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { staff: employees } = useStaffDirectory();

  const [briefing, setBriefing] = useState<StandupBriefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Speed-Log Modal State
  const [speedLogTarget, setSpeedLogTarget] = useState<{ id: number; name: string; company?: string; status: string } | null>(null);
  const [speedOutcome, setSpeedOutcome] = useState<SpeedLogPayload['outcome']>('connected');
  const [speedNotes, setSpeedNotes] = useState('');
  const [speedNewStatus, setSpeedNewStatus] = useState<LeadStatus | ''>('');
  const [speedCreateTask, setSpeedCreateTask] = useState(true);
  const [speedTaskTitle, setSpeedTaskTitle] = useState('');
  const [speedTaskDate, setSpeedTaskDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [speedSubmitting, setSpeedSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchBriefing = async () => {
    try {
      setRefreshing(true);
      const briefingRes = await authFetch('/api/standup/briefing');

      if (briefingRes.ok) {
        const data = await briefingRes.json();
        setBriefing(data.briefing);
      }
    } catch (err) {
      console.error('Failed to load standup briefing:', err);
      showToast('Error refreshing standup briefing.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBriefing();
  }, []);

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) fetchBriefing();
      }),
    [authFetch]
  );

  const openSpeedLog = (item: { id: number; name: string; company?: string; status: string }, defaultOutcome: SpeedLogPayload['outcome'] = 'connected') => {
    setSpeedLogTarget(item);
    setSpeedOutcome(defaultOutcome);
    setSpeedNotes('');
    setSpeedNewStatus(item.status as LeadStatus);
    setSpeedCreateTask(true);
    setSpeedTaskTitle(`Follow up with ${item.name} (${item.company || 'Client'})`);
    setSpeedTaskDate(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  };

  const handleSpeedLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!speedLogTarget) return;

    try {
      setSpeedSubmitting(true);
      const payload: SpeedLogPayload = {
        lead_id: speedLogTarget.id,
        outcome: speedOutcome,
        notes: speedNotes.trim() || `Recorded ${speedOutcome} touchpoint during company standup.`,
        new_status: (speedNewStatus || undefined) as LeadStatus,
        create_task: speedCreateTask && speedTaskTitle.trim()
          ? {
              title: speedTaskTitle.trim(),
              due_date: speedTaskDate,
              priority: 'medium',
            }
          : undefined,
      };

      const res = await authFetch('/api/standup/speed-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        showToast(`Speed touchpoint recorded for ${speedLogTarget.name}!`);
        setSpeedLogTarget(null);
        fetchBriefing();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to record speed log.');
      }
    } catch (err) {
      console.error('Speed log error:', err);
      showToast('Server error while saving interaction.');
    } finally {
      setSpeedSubmitting(false);
    }
  };

  const handleCompleteTask = async (taskId: number) => {
    try {
      const res = await authFetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });
      if (res.ok) {
        showToast('Task marked as completed!');
        fetchBriefing();
      }
    } catch (err) {
      console.error('Failed to complete task:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Synthesizing today's team standup briefing...</p>
        </div>
      </div>
    );
  }

  const v = briefing?.team_velocity;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300 border border-indigo-500/30">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span>Executive Morning Standup & Team Productivity</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Daily Focus & Pacing Command Center</h1>
          <p className="text-xs text-slate-300">
            Real-time briefing of inbound SLAs, stalled pipeline opportunities, today's client follow-ups, and commercial quota pacing.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('proposals')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors border border-white/10"
          >
            <FileText className="h-3.5 w-3.5 text-indigo-300" />
            <span>Proposals & Quotes</span>
          </button>
          <button
            onClick={fetchBriefing}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Standup</span>
          </button>
        </div>
      </div>

      {/* Team Velocity Bar */}
      {v && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Won Revenue / Target</span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" />
                {v.target_pct}%
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">${v.closed_this_month.toLocaleString()}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500">/ ${v.month_target.toLocaleString()}</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${Math.min(100, v.target_pct)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Inbound Response</span>
              <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                Target &lt; 2h
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{v.avg_response_hours} hrs</span>
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Within SLA</span>
            </div>
            <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">First touchpoint logged across inbound accounts</p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Tasks Completed Today</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">{v.tasks_completed_today}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500">/ {v.open_follow_ups} open remaining</span>
            </div>
            <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">Daily follow-up execution velocity</p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Proposals Pipeline</span>
              <Award className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">${v.active_proposals_val.toLocaleString()}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500">({v.active_proposals_count} quotes)</span>
            </div>
            <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">Drafted or sent commercial agreements</p>
          </div>
        </div>
      )}

      {/* Main Focus Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Panel 1: SLA Alerts (Urgent Inbound Leads) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/30 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-amber-200/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white shadow-2xs">
                  <Flame className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Inbound Lead SLA Alert</h2>
                  <p className="text-[11px] text-amber-900/70">Uncontacted inbound prospects requiring immediate first touch</p>
                </div>
              </div>
              <span className="rounded-full bg-amber-100 dark:bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-200">
                {briefing?.sla_breached_leads.length || 0} Alert{briefing?.sla_breached_leads.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {briefing?.sla_breached_leads.length === 0 ? (
                <div className="rounded-xl border border-dashed border-amber-200 dark:border-amber-500/30 bg-white/60 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500 dark:text-emerald-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-100">All Inbound Leads Contacted</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Your team has reached out to all incoming website inquiries within SLA!</p>
                </div>
              ) : (
                briefing?.sla_breached_leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-amber-400 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer" onClick={() => onNavigate('lead-detail', lead.id)}>
                          {lead.name}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">•</span>
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{lead.company || 'Enterprise'}</span>
                        <span className="rounded-md bg-amber-50 dark:bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                          {lead.hours_since_inbound}h waiting
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Rep: {lead.assigned_to_name || 'Unassigned'}</span>
                        <span>•</span>
                        <span>Region: {lead.region}</span>
                        <span>•</span>
                        <span className="font-medium text-slate-700 dark:text-slate-200">${(lead.estimated_value || 0).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => openSpeedLog(lead, 'connected')}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 transition-colors shadow-2xs"
                      >
                        <Phone className="h-3 w-3" />
                        <span>Log First Touch</span>
                      </button>
                      <button
                        onClick={() => onNavigate('lead-detail', lead.id)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100"
                        title="Open Full Deal Record"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-amber-200/50 flex items-center justify-between text-[11px] text-amber-900/80">
            <span>Target response SLA: 2 hours from lead ingest</span>
            <button
              onClick={() => onNavigate('leads')}
              className="font-semibold text-amber-800 dark:text-amber-200 hover:underline flex items-center gap-1"
            >
              <span>View All Pipeline</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Panel 2: Stalled Deals (>7 Days Inactive) */}
        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/30 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-rose-200/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500 text-white shadow-2xs">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Stalled Opportunities (&gt;7 Days Silent)</h2>
                  <p className="text-[11px] text-rose-900/70">In-progress accounts with no recorded notes or touchpoints</p>
                </div>
              </div>
              <span className="rounded-full bg-rose-100 dark:bg-rose-500/15 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:text-rose-200">
                {briefing?.stalled_deals.length || 0} Stalled
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {briefing?.stalled_deals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-rose-200 dark:border-rose-500/30 bg-white/60 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500 dark:text-emerald-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-100">No Stalled Opportunities</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">All active deals have recent interactions within the last 7 days.</p>
                </div>
              ) : (
                briefing?.stalled_deals.map((deal) => (
                  <div
                    key={deal.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-200/80 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-rose-400 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer" onClick={() => onNavigate('lead-detail', deal.id)}>
                          {deal.company || deal.name}
                        </span>
                        <span className="rounded-md bg-rose-50 dark:bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                          {deal.days_inactivity} days silent
                        </span>
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                          {deal.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">${(deal.estimated_value || 0).toLocaleString()}</span>
                        <span>•</span>
                        <span>Rep: {deal.assigned_to_name || 'Unassigned'}</span>
                        <span>•</span>
                        <span>Win Prob: {deal.probability}%</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => openSpeedLog(deal, 'followup_scheduled')}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition-colors shadow-2xs"
                      >
                        <Zap className="h-3 w-3" />
                        <span>Re-Engage</span>
                      </button>
                      <button
                        onClick={() => onNavigate('lead-detail', deal.id)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100"
                        title="Open Full Deal Record"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-rose-200/50 flex items-center justify-between text-[11px] text-rose-900/80">
            <span>Stagnation alert triggers after 7 days without CRM activity</span>
            <button
              onClick={() => onNavigate('client-database')}
              className="font-semibold text-rose-800 dark:text-rose-200 hover:underline flex items-center gap-1"
            >
              <span>Explore Client Database</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Panel 3: Today's Follow-up Tasks */}
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/30 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-indigo-200/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-2xs">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Today's Due Tasks &amp; Client Check-ins</h2>
                  <p className="text-[11px] text-indigo-900/70">Milestones and customer action items scheduled for today</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('tasks')}
                className="rounded-full bg-indigo-100 dark:bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-200 transition-colors"
              >
                {briefing?.due_tasks.length || 0} Pending
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {briefing?.due_tasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-indigo-200 dark:border-indigo-500/30 bg-white/60 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500 dark:text-emerald-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-100">All Scheduled Tasks Done</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">No overdue follow-up tasks on your agenda right now.</p>
                </div>
              ) : (
                briefing?.due_tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white dark:bg-slate-900 p-3 shadow-2xs hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        onClick={() => handleCompleteTask(task.id)}
                        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-300 dark:border-slate-600 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 transition-colors"
                        title="Mark Complete"
                      >
                        <Check className="h-3 w-3 opacity-0 hover:opacity-100" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{task.title}</p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                          {task.lead_company && <span className="font-medium text-slate-700 dark:text-slate-200">{task.lead_company}</span>}
                          <span>•</span>
                          <span>Due: {task.due_date}</span>
                          <span>•</span>
                          <span className={`font-semibold ${task.priority === 'high' ? 'text-rose-600' : 'text-slate-600'}`}>
                            {task.priority.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {task.lead_id && (
                        <button
                          onClick={() => onNavigate('lead-detail', task.lead_id!)}
                          className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300"
                        >
                          View Deal
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-indigo-200/50 flex items-center justify-between text-[11px] text-indigo-900/80">
            <span>Keep follow-up completion rates above 90% for top conversion</span>
            <button
              onClick={() => onNavigate('tasks')}
              className="font-semibold text-indigo-800 dark:text-indigo-200 hover:underline flex items-center gap-1"
            >
              <span>Manage All Tasks</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Panel 4: High-Value Deals Closing Soon */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/30 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-2xs">
                  <DollarSign className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">High-Value Opportunities Closing</h2>
                  <p className="text-[11px] text-emerald-900/70">Deals over $25k with high probability ready for final proposals</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                {briefing?.high_value_pipeline.length || 0} Opportunities
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {briefing?.high_value_pipeline.map((deal) => (
                <div
                  key={deal.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-emerald-400 transition-all"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer" onClick={() => onNavigate('lead-detail', deal.id)}>
                        {deal.company || deal.name}
                      </span>
                      <span className="rounded-md bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                        {deal.probability}% Probable
                      </span>
                      <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                        {deal.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">${(deal.estimated_value || 0).toLocaleString()}</span>
                      <span>•</span>
                      <span>Rep: {deal.assigned_to_name || 'Rep'}</span>
                      {deal.expected_close_date && (
                        <>
                          <span>•</span>
                          <span>Target: {deal.expected_close_date}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onNavigate('proposals')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs"
                    >
                      <FileText className="h-3 w-3" />
                      <span>Quote / SOW</span>
                    </button>
                    <button
                      onClick={() => onNavigate('lead-detail', deal.id)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100"
                      title="Open Full Deal Record"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-emerald-200/50 flex items-center justify-between text-[11px] text-emerald-900/80">
            <span>High probability deals account for ${briefing?.high_value_pipeline.reduce((s, d) => s + (d.estimated_value || 0), 0).toLocaleString()}</span>
            <button
              onClick={() => onNavigate('proposals')}
              className="font-semibold text-emerald-800 dark:text-emerald-200 hover:underline flex items-center gap-1"
            >
              <span>Go to Proposals Hub</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Speed-Log Modal */}
      {speedLogTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  <Zap className="h-3 w-3" />
                  <span>1-Click Speed Touchpoint Logger</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  Log Interaction: {speedLogTarget.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {speedLogTarget.company || 'Client Organization'} • Current Stage: <span className="font-semibold text-slate-700 dark:text-slate-200">{speedLogTarget.status}</span>
                </p>
              </div>
              <button
                onClick={() => setSpeedLogTarget(null)}
                className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSpeedLogSubmit} className="space-y-4">
              {/* Outcome Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">Touchpoint Outcome</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'connected', label: '📞 Connected Call', desc: 'Spoke with buyer' },
                    { id: 'voicemail', label: '🎙️ Left Voicemail', desc: 'Waiting callback' },
                    { id: 'demo_done', label: '🖥️ Conducted Demo', desc: 'Product shown' },
                    { id: 'negotiation_note', label: '🤝 Pricing / Terms', desc: 'Discount or SOW' },
                    { id: 'gatekeeper', label: '🚪 Gatekeeper', desc: 'Reached assistant' },
                    { id: 'followup_scheduled', label: '📅 Re-engaged', desc: 'Scheduled touch' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSpeedOutcome(item.id as any)}
                      className={`flex flex-col items-start rounded-xl p-2.5 text-left border transition-all ${
                        speedOutcome === item.id
                          ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 shadow-xs ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-bold">{item.label}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interaction Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Interaction Notes</label>
                <textarea
                  rows={3}
                  value={speedNotes}
                  onChange={(e) => setSpeedNotes(e.target.value)}
                  placeholder="Key discussion points, objections, buyer sentiment, or agreed next steps..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Stage Transition */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Advance Pipeline Stage (Optional)</label>
                <select
                  value={speedNewStatus}
                  onChange={(e) => setSpeedNewStatus(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Keep current stage ({speedLogTarget.status})</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Demo Scheduled">Demo Scheduled</option>
                  <option value="Negotiation">Negotiation</option>
                  <option value="Closed Won">Closed Won (Customer Won!)</option>
                  <option value="Closed Lost">Closed Lost</option>
                </select>
              </div>

              {/* Next Follow-up Task */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 p-3 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={speedCreateTask}
                    onChange={(e) => setSpeedCreateTask(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 h-4 w-4"
                  />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Auto-schedule next follow-up task</span>
                </label>

                {speedCreateTask && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={speedTaskTitle}
                        onChange={(e) => setSpeedTaskTitle(e.target.value)}
                        placeholder="Task title..."
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                      />
                    </div>
                    <div>
                      <input
                        type="date"
                        value={speedTaskDate}
                        onChange={(e) => setSpeedTaskDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSpeedLogTarget(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={speedSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50"
                >
                  {speedSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>Save Touchpoint &amp; Schedule Task</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
