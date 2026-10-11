import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  Sparkles,
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  Sliders,
  ChevronDown,
  ChevronUp,
  Inbox,
  AlertCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EmailWorkflow, EmailLog } from '../types';

export const EmailWorkflowsPage: React.FC = () => {
  const { authFetch } = useAuth();
  const [workflows, setWorkflows] = useState<EmailWorkflow[]>([]);
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals & Test Send
  const [editingWorkflow, setEditingWorkflow] = useState<EmailWorkflow | null>(null);
  const [testSendWorkflow, setTestSendWorkflow] = useState<EmailWorkflow | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [testResult, setTestResult] = useState<any>(null);
  const [isSendingTest, setIsSendingTest] = useState(false);

  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [wfRes, logsRes] = await Promise.all([
        authFetch('/api/email-workflows'),
        authFetch('/api/email-logs'),
      ]);

      if (wfRes.ok) {
        const wfData = await wfRes.json();
        setWorkflows(wfData.workflows || []);
      }
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData.logs || []);
      }
    } catch (err) {
      console.error('Failed to load email workflows data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleActive = async (workflow: EmailWorkflow) => {
    try {
      const nextActive = !workflow.is_active;
      const res = await authFetch(`/api/email-workflows/${workflow.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: nextActive }),
      });

      if (res.ok) {
        setWorkflows((prev) =>
          prev.map((w) => (w.id === workflow.id ? { ...w, is_active: nextActive } : w))
        );
        showToast(`Workflow ${nextActive ? 'activated' : 'paused'}`);
      }
    } catch (err) {
      console.error('Failed to toggle workflow:', err);
    }
  };

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkflow) return;

    try {
      const res = await authFetch(`/api/email-workflows/${editingWorkflow.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: editingWorkflow.subject,
          body_template: editingWorkflow.body_template,
          is_active: editingWorkflow.is_active,
        }),
      });

      if (res.ok) {
        setEditingWorkflow(null);
        showToast('Workflow template saved');
        fetchData();
      }
    } catch (err) {
      console.error('Failed to update workflow:', err);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testSendWorkflow) return;

    setIsSendingTest(true);
    setTestResult(null);
    try {
      const res = await authFetch('/api/email-workflows/test-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowId: testSendWorkflow.id,
          testEmail: testEmail || 'test@example.com',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setTestResult(data);
        showToast('Test email dispatched to outbox log');
        // Refresh logs to show the new test send!
        const lRes = await authFetch('/api/email-logs');
        if (lRes.ok) {
          const lData = await lRes.json();
          setLogs(lData.logs || []);
        }
      }
    } catch (err) {
      console.error('Test send failed:', err);
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Automated Email Marketing Workflows
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Event-driven email automations triggered automatically on lead creation and pipeline stage transitions.
          </p>
        </div>
      </div>

      {/* Workflows Grid */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Configured Workflow Triggers
        </h2>

        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workflows.map((wf) => (
              <div
                key={wf.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-indigo-200 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{wf.name}</h3>
                      <p className="mt-0.5 text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                        Trigger: {wf.trigger_event}
                      </p>
                    </div>

                    {/* Active toggle */}
                    <button
                      type="button"
                      onClick={() => handleToggleActive(wf)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                        wf.is_active ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white dark:bg-slate-900 shadow-xs ring-0 transition duration-200 ease-in-out ${
                          wf.is_active ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-3 rounded-lg border border-slate-100 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-800/50 p-3 space-y-1">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Subject: <span className="font-normal text-slate-600 dark:text-slate-300">{wf.subject}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {wf.body_template}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-3">
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    Status: <strong className={wf.is_active ? 'text-emerald-700' : 'text-slate-400'}>{wf.is_active ? 'Active' : 'Paused'}</strong>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setTestSendWorkflow(wf);
                        setTestEmail('');
                        setTestResult(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Send className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                      <span>Test Send</span>
                    </button>

                    <button
                      onClick={() => setEditingWorkflow(wf)}
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/15"
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>Edit Template</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Outbox Delivery Logs Table */}
      <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-5 py-3.5 bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Email Outbox & Delivery History</h3>
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500">{logs.length} logged emails</span>
        </div>

        {logs.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
            No marketing emails sent yet. Submit a lead on the public form to trigger an automated intro!
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.map((log) => {
              const isExpanded = expandedLogId === log.id;
              return (
                <div key={log.id} className="p-4 hover:bg-slate-50/60 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{log.subject}</span>
                        <span
                          className={`rounded-full px-2 py-0.2 text-[10px] font-bold ${
                            ['sent', 'delivered'].includes(String(log.status).toLowerCase())
                              ? 'bg-emerald-100 text-emerald-800'
                              : String(log.status).toLowerCase() === 'failed'
                                ? 'bg-rose-100 text-rose-700'
                                : String(log.status).toLowerCase() === 'queued'
                                  ? 'bg-sky-100 text-sky-700'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {log.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        To: <span className="font-medium text-slate-700 dark:text-slate-200">{log.recipient_name}</span> ({log.recipient_email})
                        {log.lead_company && <span> • {log.lead_company}</span>}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
                      <span>{new Date(log.sent_at).toLocaleString()}</span>
                      <button
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 font-medium"
                      >
                        {isExpanded ? 'Hide' : 'Preview'}
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-mono leading-relaxed">
                      {log.body}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Edit Template */}
      {editingWorkflow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Edit Workflow: {editingWorkflow.name}
              </h3>
              <button
                onClick={() => setEditingWorkflow(null)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkflow} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Email Subject
                </label>
                <input
                  type="text"
                  required
                  value={editingWorkflow.subject}
                  onChange={(e) =>
                    setEditingWorkflow({ ...editingWorkflow, subject: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Email Body Template
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    Supports: {`{{name}}, {{company}}, {{rep_name}}, {{rep_email}}`}
                  </span>
                </div>
                <textarea
                  rows={7}
                  required
                  value={editingWorkflow.body_template}
                  onChange={(e) =>
                    setEditingWorkflow({
                      ...editingWorkflow,
                      body_template: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2.5 text-xs text-slate-900 dark:text-white font-mono focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="edit-wf-active"
                  checked={Boolean(editingWorkflow.is_active)}
                  onChange={(e) =>
                    setEditingWorkflow({
                      ...editingWorkflow,
                      is_active: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500"
                />
                <label htmlFor="edit-wf-active" className="text-xs text-slate-700 dark:text-slate-200 font-medium">
                  Active Workflow
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingWorkflow(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Test Send */}
      {testSendWorkflow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Test Dispatch: {testSendWorkflow.name}
              </h3>
              <button
                onClick={() => setTestSendWorkflow(null)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSendTest} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Recipient Test Email Address
                </label>
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="e.g. your-email@company.com"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 p-2 text-xs text-slate-900 dark:text-white focus:border-indigo-600 focus:outline-hidden"
                />
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Leave blank to use recent lead email. Email will be formatted with dynamic variables and logged into the outbox.
                </p>
              </div>

              {testResult && (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 p-3 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{testResult.message}</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                    Subject: {testResult.preview?.subject}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTestSendWorkflow(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSendingTest}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isSendingTest ? 'Sending...' : 'Trigger Send'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
