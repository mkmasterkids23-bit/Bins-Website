import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Building,
  Mail,
  Phone,
  Clock,
  Send,
  User,
  CheckCircle2,
  MailCheck,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Flame,
  Copy,
  ExternalLink,
  Edit2,
  Check,
  Award,
  Sparkles,
  AlertTriangle,
  ShieldAlert,
  ListChecks,
  Plus,
  Square,
  FileText,
  Loader2,
  TrendingUp,
  Calendar,
  Zap,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  Lead,
  ActivityNote,
  EmailLog,
  LeadStatus,
  User as UserType,
  Task,
  WonHandoffPacket,
  DealRiskAssessment,
} from '../types';
import { AIDraftEmailModal } from '../components/AIDraftEmailModal';
import { AIMeetingModal } from '../components/AIMeetingModal';

interface LeadDetailPageProps {
  leadId: number;
  onBack: () => void;
  onNavigate?: (view: string, leadId?: number) => void;
}

type TabKey = 'activity' | 'tasks' | 'ai' | 'emails' | 'handoff';

export const LeadDetailPage: React.FC<LeadDetailPageProps> = ({ leadId, onBack, onNavigate }) => {
  const { user, authFetch } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState<ActivityNote[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active main tab
  const [activeTab, setActiveTab] = useState<TabKey>('activity');

  // Quick edit value
  const [isEditingValue, setIsEditingValue] = useState(false);
  const [valueInput, setValueInput] = useState('');

  // Probability & Close Date
  const [isEditingMetrics, setIsEditingMetrics] = useState(false);
  const [probabilityInput, setProbabilityInput] = useState('50');
  const [closeDateInput, setCloseDateInput] = useState('');

  // AI & Modals
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [timelineBriefing, setTimelineBriefing] = useState<any | null>(null);
  const [synthesizingTimeline, setSynthesizingTimeline] = useState(false);
  const [riskAssessment, setRiskAssessment] = useState<DealRiskAssessment | null>(null);
  const [evaluatingRisk, setEvaluatingRisk] = useState(false);

  // Task quick add
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Notes
  const [newNote, setNewNote] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  // Toast & Email Expansion
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [expandedEmailId, setExpandedEmailId] = useState<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`Copied ${label} to clipboard!`);
  };

  const fetchLeadDetails = async () => {
    try {
      setLoading(true);
      const res = await authFetch(`/api/leads/${leadId}`);
      if (!res.ok) {
        if (res.status === 403) {
          setError('Forbidden: You do not have permission to access this lead.');
        } else {
          setError('Lead not found.');
        }
        return;
      }
      const data = await res.json();
      setLead(data.lead);
      setValueInput(String(data.lead.estimated_value || 15000));
      setProbabilityInput(String(data.lead.probability ?? 50));
      setCloseDateInput(data.lead.expected_close_date || '');
      setNotes(data.notes || []);
      setEmailLogs(data.emailLogs || []);
      setTasks(data.tasks || []);

      if (data.lead.timeline_summary) {
        try {
          setTimelineBriefing(JSON.parse(data.lead.timeline_summary));
        } catch {
          // ignore
        }
      }

      if (data.lead.risk_level) {
        try {
          const parsedReasons = data.lead.risk_reasons ? JSON.parse(data.lead.risk_reasons) : [];
          setRiskAssessment({
            leadId: data.lead.id,
            dealName: data.lead.name,
            riskScore: data.lead.ai_score || 50,
            riskLevel: data.lead.risk_level as any,
            riskFactors: parsedReasons,
            mitigationStep: 'Engage secondary champion and schedule technical alignment call.',
          });
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setError('Network error while loading lead.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    if (!isAdmin) return;
    try {
      const res = await authFetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.users || []);
      }
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    }
  };

  useEffect(() => {
    fetchLeadDetails();
    fetchEmployees();
  }, [leadId]);

  const handleStatusChange = async (newStatus: LeadStatus) => {
    if (!lead) return;
    try {
      const res = await authFetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        showToast(`Pipeline stage changed to: ${newStatus}`);
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handlePriorityChange = async (newPriority: 'High' | 'Medium' | 'Low') => {
    if (!lead) return;
    try {
      const res = await authFetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority }),
      });

      if (res.ok) {
        showToast(`Priority updated: ${newPriority}`);
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to update priority:', err);
    }
  };

  const handleSaveValue = async () => {
    if (!lead) return;
    const num = parseInt(valueInput.replace(/\D/g, ''), 10);
    if (isNaN(num) || num < 0) {
      showToast('Please enter a valid dollar amount');
      return;
    }

    try {
      const res = await authFetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estimated_value: num }),
      });

      if (res.ok) {
        setIsEditingValue(false);
        showToast(`Deal value updated: $${num.toLocaleString()}`);
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to update value:', err);
    }
  };

  const handleSaveMetrics = async () => {
    if (!lead) return;
    const prob = parseInt(probabilityInput, 10);
    try {
      const res = await authFetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          probability: isNaN(prob) ? 50 : Math.min(100, Math.max(0, prob)),
          expected_close_date: closeDateInput || null,
        }),
      });

      if (res.ok) {
        setIsEditingMetrics(false);
        showToast('Forecasting parameters saved');
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to update forecasting metrics:', err);
    }
  };

  const handleReassign = async (newAssignedTo: string) => {
    if (!lead || !isAdmin) return;
    try {
      const assignedVal = newAssignedTo === 'unassigned' ? null : Number(newAssignedTo);
      const res = await authFetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_to: assignedVal }),
      });

      if (res.ok) {
        showToast('Lead reassigned successfully');
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to reassign:', err);
    }
  };

  const handleSynthesizeTimeline = async () => {
    setSynthesizingTimeline(true);
    setActiveTab('ai');
    try {
      const res = await authFetch('/api/ai/summarize-timeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId }),
      });
      if (res.ok) {
        const data = await res.json();
        setTimelineBriefing(data.synthesis);
        showToast('Executive timeline briefing generated');
      }
    } catch (err) {
      console.error('Failed to synthesize timeline:', err);
    } finally {
      setSynthesizingTimeline(false);
    }
  };

  const handleEvaluateRisk = async () => {
    setEvaluatingRisk(true);
    setActiveTab('ai');
    try {
      const res = await authFetch('/api/ai/evaluate-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId }),
      });
      if (res.ok) {
        const data = await res.json();
        setRiskAssessment(data.assessment);
        showToast(`Risk assessed: ${data.assessment?.riskLevel?.toUpperCase()} (Score: ${data.assessment?.riskScore})`);
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to evaluate risk:', err);
    } finally {
      setEvaluatingRisk(false);
    }
  };

  const handleToggleTask = async (task: Task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));

    try {
      await authFetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch (err) {
      console.error('Failed to toggle task:', err);
      fetchLeadDetails();
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      const res = await authFetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskTitle.trim(),
          lead_id: leadId,
          due_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          priority: 'medium',
          assigned_to: user?.id,
        }),
      });
      if (res.ok) {
        setNewTaskTitle('');
        setIsAddingTask(false);
        showToast('Action item created');
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to create task:', err);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || !newNote.trim()) return;

    setIsSubmittingNote(true);
    try {
      const res = await authFetch(`/api/leads/${lead.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: newNote }),
      });

      if (res.ok) {
        setNewNote('');
        showToast('Interaction note saved');
        fetchLeadDetails();
      }
    } catch (err) {
      console.error('Failed to add note:', err);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
        <p className="font-semibold">{error || 'Lead not found.'}</p>
        <button
          onClick={onBack}
          className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
        >
          Return to Pipeline
        </button>
      </div>
    );
  }

  const pipelineStages: LeadStatus[] = [
    'New',
    'Contacted',
    'Demo Scheduled',
    'Negotiation',
    'Closed Won',
  ];

  const currentStageIndex = pipelineStages.indexOf(lead.status as LeadStatus);

  let handoffPacket: WonHandoffPacket | null = null;
  if (lead.handoff_packet) {
    try {
      handoffPacket = JSON.parse(lead.handoff_packet);
    } catch {
      // ignore
    }
  }

  const pendingTasksCount = tasks.filter((t) => t.status !== 'completed').length;

  return (
    <div className="space-y-5">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Clean Top Navigation & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
        <button
          onClick={onBack}
          id="lead-detail-back-btn"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors self-start"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Deals</span>
        </button>

        {/* Clean, balanced actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsEmailModalOpen(true)}
            id="copilot-draft-email-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <Mail className="h-3.5 w-3.5 text-slate-500" />
            <span>Draft Email</span>
          </button>

          <button
            onClick={() => setIsMeetingModalOpen(true)}
            id="copilot-summarize-call-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <FileText className="h-3.5 w-3.5 text-slate-500" />
            <span>Log Call</span>
          </button>

          <button
            onClick={handleSynthesizeTimeline}
            disabled={synthesizingTimeline}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors shadow-2xs"
          >
            {synthesizingTimeline ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            )}
            <span>AI Brief</span>
          </button>

          {onNavigate && (
            <button
              onClick={() => onNavigate('proposals', lead.id)}
              id="btn-lead-create-proposal"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-2xs ml-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Proposal</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Structured Executive Header & Interactive Stage Stepper */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        {/* Deal Identity & Core Metrics */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold text-base shadow-2xs">
              {lead.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">{lead.name}</h1>
                <span className="text-xs font-semibold text-slate-500">
                  {lead.company_name_full || lead.company || 'Private Entity'}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {lead.region}
                </span>

                {/* Priority Badge */}
                <select
                  value={lead.priority || 'Medium'}
                  onChange={(e) => handlePriorityChange(e.target.value as any)}
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold cursor-pointer transition-colors focus:outline-none ${
                    lead.priority === 'High'
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : lead.priority === 'Low'
                      ? 'border-slate-200 bg-slate-50 text-slate-600'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  <option value="High">🔥 High Priority</option>
                  <option value="Medium">⚡ Medium Priority</option>
                  <option value="Low">🟢 Low Priority</option>
                </select>

                {/* Risk Badge */}
                {lead.risk_level && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                      lead.risk_level === 'high'
                        ? 'bg-rose-100 text-rose-800'
                        : lead.risk_level === 'medium'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    <ShieldAlert className="h-3 w-3" />
                    {lead.risk_level} Risk
                  </span>
                )}
              </div>

              <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                <span>Inbound via <strong>{lead.source}</strong></span>
                <span>•</span>
                <span>Owner: <strong>{lead.assigned_to_name || 'Unassigned Pool'}</strong></span>
                <span>•</span>
                <span>Created {new Date(lead.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar: Deal Value & Win Probability */}
          <div className="flex items-center gap-3 self-start lg:self-center">
            {/* Deal Value Editor */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Deal Value
              </span>
              {isEditingValue ? (
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs font-bold text-slate-400">$</span>
                  <input
                    type="number"
                    value={valueInput}
                    onChange={(e) => setValueInput(e.target.value)}
                    className="w-20 rounded border border-indigo-400 bg-white p-0.5 text-xs font-bold text-slate-900"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveValue}
                    className="rounded bg-indigo-600 p-1 text-white hover:bg-indigo-700"
                  >
                    <Check className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsEditingValue(true)}
                  className="flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-800"
                  title="Click to edit value"
                >
                  <span>${(lead.estimated_value || 15000).toLocaleString()}</span>
                  <Edit2 className="h-3 w-3 text-slate-400" />
                </button>
              )}
            </div>

            {/* Probability & Target Date */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Win Prob / Close
              </span>
              <div className="flex items-center gap-1.5 mt-0.5 text-xs font-semibold text-slate-800">
                <span>{lead.probability ?? 50}%</span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-600">
                  {lead.expected_close_date ? lead.expected_close_date : 'No date'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Visual Pipeline Stage Stepper */}
        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs mb-1.5 font-semibold text-slate-500">
            <span>Pipeline Progression</span>
            {lead.status === 'Closed Lost' ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                <XCircle className="h-3.5 w-3.5" /> Closed Lost
              </span>
            ) : lead.status === 'Closed Won' ? (
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <Award className="h-3.5 w-3.5" /> Deal Won
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {pipelineStages.map((stage, idx) => {
              const isCurrent = lead.status === stage;
              const isPassed = currentStageIndex > idx;
              return (
                <button
                  key={stage}
                  onClick={() => handleStatusChange(stage)}
                  className={`group relative flex flex-col items-center justify-center rounded-xl p-2 text-center transition-all ${
                    isCurrent
                      ? 'bg-indigo-600 text-white font-bold shadow-xs'
                      : isPassed
                      ? 'bg-indigo-50 text-indigo-900 font-semibold hover:bg-indigo-100'
                      : 'bg-slate-50 text-slate-500 font-medium hover:bg-slate-100 hover:text-slate-700'
                  }`}
                  title={`Move to ${stage}`}
                >
                  <span className="text-[10px] tracking-wide uppercase opacity-75">
                    Step {idx + 1}
                  </span>
                  <span className="text-xs truncate max-w-full">{stage}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Mark Lost toggle if deal went cold */}
          {lead.status !== 'Closed Lost' && (
            <div className="mt-2 flex justify-end">
              <button
                onClick={() => handleStatusChange('Closed Lost')}
                className="text-[11px] font-medium text-slate-400 hover:text-rose-600 transition-colors"
              >
                Mark as Closed Lost
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Streamlined Clean 2-Column Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Tabbed Workspace Area */}
        <div className="lg:col-span-8 space-y-4">
          {/* Clean Segmented Tab Navigation */}
          <div className="flex items-center gap-1 border-b border-slate-200 pb-px overflow-x-auto">
            <button
              onClick={() => setActiveTab('activity')}
              id="tab-activity-btn"
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'activity'
                  ? 'border-indigo-600 text-indigo-600 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Activity & Notes</span>
              <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] text-slate-600">
                {notes.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('tasks')}
              id="tab-tasks-btn"
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'tasks'
                  ? 'border-indigo-600 text-indigo-600 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>Tasks & Next Steps</span>
              {pendingTasksCount > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-bold text-amber-800">
                  {pendingTasksCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('ai')}
              id="tab-ai-btn"
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'ai'
                  ? 'border-indigo-600 text-indigo-600 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              <span>AI Deal Intelligence</span>
              {(timelineBriefing || riskAssessment) && (
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('emails')}
              id="tab-emails-btn"
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'emails'
                  ? 'border-indigo-600 text-indigo-600 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <MailCheck className="h-3.5 w-3.5" />
              <span>Sent Emails</span>
              <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] text-slate-600">
                {emailLogs.length}
              </span>
            </button>

            {(lead.status === 'Closed Won' || handoffPacket) && (
              <button
                onClick={() => setActiveTab('handoff')}
                id="tab-handoff-btn"
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'handoff'
                    ? 'border-emerald-600 text-emerald-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-emerald-700'
                }`}
              >
                <Award className="h-3.5 w-3.5 text-emerald-600" />
                <span>Onboarding Dossier</span>
              </button>
            )}
          </div>

          {/* TAB CONTENT: Activity & Notes */}
          {activeTab === 'activity' && (
            <div className="space-y-4">
              {/* Note Logging Input */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <form onSubmit={handleAddNote} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">
                      Add Interaction Note / Call Summary
                    </label>
                    <span className="text-[11px] text-slate-400">
                      Markdown & plain text supported
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    id="add-note-textarea"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Log discovery takeaways, champion objections, pricing responses..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none transition-colors"
                  />

                  {/* Pre-Approved Company Snippets */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Quick Snippets:
                    </span>
                    {[
                      'Discovery call completed: Technical requirements & timeline documented.',
                      'Shared standard commercial pricing tier and projected ROI analysis.',
                      'Followed up on decision criteria with procurement and legal.',
                      'Client requested formal SOW with pilot deployment terms.',
                    ].map((snippet, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setNewNote((prev) => (prev ? prev + '\n' + snippet : snippet))
                        }
                        className="rounded-full bg-slate-100 hover:bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600 transition-colors cursor-pointer"
                      >
                        + {snippet.slice(0, 26)}...
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setIsMeetingModalOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Summarize from call transcript instead</span>
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingNote || !newNote.trim()}
                      id="add-note-btn"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-40 transition-colors"
                    >
                      <Send className="h-3 w-3" />
                      <span>Post Note</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Timeline of Notes */}
              <div className="space-y-3">
                {notes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                    No activity notes yet. Post a note above or use the AI Meeting Summarizer.
                  </div>
                ) : (
                  notes.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-2xs space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{item.author_name}</span>
                          {item.author_role && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[9px] font-bold text-slate-500 uppercase">
                              {item.author_role}
                            </span>
                          )}
                        </div>
                        <span className="text-slate-400">
                          {new Date(item.created_at).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {item.note}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB CONTENT: Tasks & Next Steps */}
          {activeTab === 'tasks' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Action Items & Follow-ups
                  </h3>
                  <p className="text-xs text-slate-500">
                    Track deliverables, next steps, and customer commitments
                  </p>
                </div>
                <button
                  onClick={() => setIsAddingTask(!isAddingTask)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAddingTask ? 'Cancel' : 'New Task'}</span>
                </button>
              </div>

              {isAddingTask && (
                <form onSubmit={handleCreateTask} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="e.g., Send revised enterprise security SLA agreement..."
                    className="flex-1 rounded-xl border border-indigo-300 p-2 text-xs focus:border-indigo-600 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Add
                  </button>
                </form>
              )}

              {tasks.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  No pending action items for this deal. Click "+ New Task" or auto-extract tasks from meeting notes.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {tasks.map((task) => {
                    const isDone = task.status === 'completed';
                    return (
                      <div
                        key={task.id}
                        className={`flex items-center justify-between py-2.5 text-xs transition-colors ${
                          isDone ? 'opacity-50' : 'hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleToggleTask(task)}
                            className="text-indigo-600 hover:text-indigo-800"
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-300 hover:text-indigo-600" />
                            )}
                          </button>
                          <span
                            className={
                              isDone ? 'line-through text-slate-400 font-normal' : 'text-slate-800 font-medium'
                            }
                          >
                            {task.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">Due {task.due_date}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: AI Deal Intelligence & Copilot */}
          {activeTab === 'ai' && (
            <div className="space-y-4">
              {/* Quick AI Diagnostic Triggers */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Gemini Copilot Diagnostics
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Generate an executive summary, evaluate deal stall risk, or draft stage-aware emails.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSynthesizeTimeline}
                    disabled={synthesizingTimeline}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 shadow-2xs transition-colors"
                  >
                    {synthesizingTimeline ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Zap className="h-3.5 w-3.5" />
                    )}
                    <span>{timelineBriefing ? 'Refresh Brief' : 'Generate Brief'}</span>
                  </button>

                  <button
                    onClick={handleEvaluateRisk}
                    disabled={evaluatingRisk}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 shadow-2xs transition-colors"
                  >
                    {evaluatingRisk ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    )}
                    <span>{riskAssessment ? 'Recalculate Risk' : 'Assess Risk'}</span>
                  </button>
                </div>
              </div>

              {/* Deal Risk Heuristics Card */}
              {riskAssessment && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/30 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Risk Analysis: {riskAssessment.riskLevel.toUpperCase()} (Score: {riskAssessment.riskScore}/100)
                      </h4>
                    </div>
                    <span className="text-[11px] font-medium text-amber-800">
                      Evaluated via stage heuristics
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {riskAssessment.riskFactors?.map((factor, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-950 shadow-2xs"
                      >
                        ⚠️ {factor}
                      </span>
                    ))}
                  </div>
                  {riskAssessment.mitigationStep && (
                    <div className="rounded-xl bg-white/80 p-3 border border-amber-200/80 text-xs text-amber-950">
                      <strong className="block text-[10px] uppercase font-bold text-amber-800 mb-0.5">
                        Recommended Action:
                      </strong>
                      {riskAssessment.mitigationStep}
                    </div>
                  )}
                </div>
              )}

              {/* Executive Timeline Synthesis Briefing */}
              {timelineBriefing ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-indigo-600" />
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Executive Timeline Briefing
                      </h4>
                    </div>
                    <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                      Momentum: {timelineBriefing.dealMomentum || 'Moderate'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-800 leading-relaxed">
                    {timelineBriefing.executiveBrief}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 space-y-1.5">
                      <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                        Key Client Needs
                      </span>
                      <ul className="space-y-1 text-slate-600">
                        {timelineBriefing.keyNeeds?.map((need: string, i: number) => (
                          <li key={i}>• {need}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 space-y-1.5">
                      <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                        Next Recommended Steps
                      </span>
                      <ul className="space-y-1 text-slate-600">
                        {timelineBriefing.recommendedNextSteps?.map((step: string, i: number) => (
                          <li key={i}>• {step}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                  Click "Generate Brief" above to compile deal timeline and momentum intelligence.
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: Automated Email Delivery Logs */}
          {activeTab === 'emails' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Automated Drip & Workflow Outbox
                  </h3>
                  <p className="text-xs text-slate-500">
                    Review messages dispatched automatically by onboarding or nurture triggers
                  </p>
                </div>
                <span className="text-xs text-slate-400 font-semibold">{emailLogs.length} logged</span>
              </div>

              {emailLogs.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  No automated marketing emails dispatched for this lead yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {emailLogs.map((log) => {
                    const isExpanded = expandedEmailId === log.id;
                    return (
                      <div
                        key={log.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-slate-900 leading-tight">
                            {log.subject}
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800 shrink-0 uppercase">
                            {log.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>Sequence: {log.workflow_name || 'Automated Rule'}</span>
                          <span>{new Date(log.sent_at).toLocaleString()}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedEmailId(isExpanded ? null : log.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="h-3 w-3" /> Hide content
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3 w-3" /> View email copy
                            </>
                          )}
                        </button>

                        {isExpanded && (
                          <div className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-[11px] text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">
                            {log.body}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: Customer Success Onboarding Dossier (Closed Won) */}
          {activeTab === 'handoff' && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-emerald-600" />
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                      Customer Success Handoff Dossier
                    </h3>
                    <p className="text-xs text-slate-500">
                      Transition package compiled from sales discovery milestones
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const text = JSON.stringify(handoffPacket, null, 2);
                    copyToClipboard(text, 'Handoff Dossier');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors"
                >
                  <Copy className="h-3 w-3" />
                  <span>Copy Dossier</span>
                </button>
              </div>

              {handoffPacket ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="rounded-xl bg-white p-4 border border-emerald-100 space-y-2">
                    <span className="font-bold text-emerald-800 uppercase text-[10px] tracking-wider block">
                      Promised Deliverables
                    </span>
                    <ul className="space-y-1 text-slate-700">
                      {handoffPacket.promisedDeliverables?.map((d, i) => (
                        <li key={i}>• {d}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-white p-4 border border-emerald-100 space-y-2">
                    <span className="font-bold text-emerald-800 uppercase text-[10px] tracking-wider block">
                      First 30-Days Action Items
                    </span>
                    <ul className="space-y-1 text-slate-700">
                      {handoffPacket.first30DaysChecklist?.map((c, i) => (
                        <li key={i}>[ ] {c}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-white p-4 border border-emerald-100 space-y-2">
                    <span className="font-bold text-emerald-800 uppercase text-[10px] tracking-wider block">
                      Technical Requirements
                    </span>
                    <ul className="space-y-1 text-slate-700">
                      {handoffPacket.technicalRequirements?.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  No automated handoff dossier has been synthesized yet.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right Column (4 cols): Sticky Profile & Account Summary */}
        <div className="lg:col-span-4 space-y-4">
          {/* Primary Contact Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Primary Contact & Account
            </h3>

            <div className="space-y-3 text-xs">
              {/* Email */}
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                <div className="flex items-center gap-2 truncate">
                  <Mail className="h-4 w-4 text-indigo-600 shrink-0" />
                  <div className="truncate">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Email</span>
                    <span className="font-medium text-slate-900 truncate block">{lead.email}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-1">
                  <button
                    onClick={() => copyToClipboard(lead.email, 'email')}
                    className="p-1 text-slate-400 hover:text-slate-700"
                    title="Copy Email"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={`mailto:${lead.email}`}
                    className="p-1 text-slate-400 hover:text-indigo-600"
                    title="Send Email"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Phone */}
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                <div className="flex items-center gap-2 truncate">
                  <Phone className="h-4 w-4 text-indigo-600 shrink-0" />
                  <div className="truncate">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Phone</span>
                    <span className="font-medium text-slate-900 truncate block">
                      {lead.phone || 'Not provided'}
                    </span>
                  </div>
                </div>
                {lead.phone && (
                  <div className="flex items-center gap-1 shrink-0 ml-1">
                    <button
                      onClick={() => copyToClipboard(lead.phone, 'phone')}
                      className="p-1 text-slate-400 hover:text-slate-700"
                      title="Copy Phone"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href={`tel:${lead.phone}`}
                      className="p-1 text-slate-400 hover:text-indigo-600"
                      title="Call"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>

              {/* Company & Region */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                  <span className="text-slate-400 block font-semibold uppercase text-[9px]">
                    Company
                  </span>
                  <span className="font-semibold text-slate-800 truncate block mt-0.5">
                    {lead.company_name_full || lead.company || 'Private'}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                  <span className="text-slate-400 block font-semibold uppercase text-[9px]">
                    Territory
                  </span>
                  <span className="font-semibold text-slate-800 truncate block mt-0.5">
                    {lead.region}
                  </span>
                </div>
              </div>

              {/* Assigned Representative & Reassignment */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                <span className="text-slate-400 block font-semibold uppercase text-[9px]">
                  Assigned Representative
                </span>
                {isAdmin ? (
                  <select
                    id="lead-reassign-dropdown"
                    value={lead.assigned_to ? String(lead.assigned_to) : 'unassigned'}
                    onChange={(e) => handleReassign(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-1.5 text-xs font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="unassigned">⚠️ Unassigned (Pool)</option>
                    {employees
                      .filter((e) => e.role === 'employee')
                      .map((emp) => (
                        <option key={emp.id} value={String(emp.id)}>
                          {emp.name} ({emp.email})
                        </option>
                      ))}
                  </select>
                ) : (
                  <span className="font-semibold text-slate-800 text-xs block mt-0.5">
                    {lead.assigned_to_name || 'Unassigned'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Forecasting & Parameters Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Pipeline Forecasting
              </h3>
              {!isEditingMetrics && (
                <button
                  onClick={() => setIsEditingMetrics(true)}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Edit
                </button>
              )}
            </div>

            {isEditingMetrics ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Win Probability (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={probabilityInput}
                    onChange={(e) => setProbabilityInput(e.target.value)}
                    className="w-full rounded-lg border border-indigo-300 p-1.5 font-bold text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Expected Close Date
                  </label>
                  <input
                    type="date"
                    value={closeDateInput}
                    onChange={(e) => setCloseDateInput(e.target.value)}
                    className="w-full rounded-lg border border-indigo-300 p-1.5 font-medium text-xs"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    onClick={() => setIsEditingMetrics(false)}
                    className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveMetrics}
                    className="px-3 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Win Likelihood
                  </span>
                  <span className="text-base font-bold text-slate-900 mt-0.5 block">
                    {lead.probability ?? 50}%
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Target Close
                  </span>
                  <span className="text-xs font-semibold text-slate-800 mt-1 block truncate">
                    {lead.expected_close_date || 'Unscheduled'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Initial Inbound Inquiry Message */}
          {lead.message && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Inbound Prospect Inquiry
              </span>
              <p className="text-xs text-slate-600 italic bg-slate-50/70 p-3 rounded-xl border border-slate-100 leading-relaxed">
                "{lead.message}"
              </p>
            </div>
          )}
        </div>
      </div>

      {/* AI Draft Email Modal */}
      <AIDraftEmailModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        leadId={lead.id}
        leadName={lead.name}
        leadCompany={lead.company_name_full || lead.company}
        leadEmail={lead.email}
        currentStage={lead.status}
        onEmailSent={() => {
          fetchLeadDetails();
          showToast(`Email dispatched to ${lead.email}`);
        }}
      />

      {/* AI Meeting Summarizer Modal */}
      <AIMeetingModal
        isOpen={isMeetingModalOpen}
        onClose={() => setIsMeetingModalOpen(false)}
        leadId={lead.id}
        leadName={lead.name}
        onSummarySaved={fetchLeadDetails}
      />
    </div>
  );
};
