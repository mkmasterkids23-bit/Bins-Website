import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Zap,
  Globe,
  FileSpreadsheet,
  Users,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  Play,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Layers,
  Clock,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type TabKey = 'automations' | 'website' | 'sheets' | 'general';

export const SettingsPage: React.FC = () => {
  const { user, authFetch } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('automations');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Automations state
  const [rules, setRules] = useState<any[]>([]);
  const [autoLogs, setAutoLogs] = useState<any[]>([]);
  const [testingAuto, setTestingAuto] = useState(false);

  // Website Integration state
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [testInquirySubmitting, setTestInquirySubmitting] = useState(false);
  const [testName, setTestName] = useState('Elena Gilbert');
  const [testEmail, setTestEmail] = useState('elena@mysticcloud.io');
  const [testCompany, setTestCompany] = useState('Mystic Cloud Labs');
  const [testMessage, setTestMessage] = useState('Looking for automated CRM pipeline and lead routing demo.');
  const [testValue, setTestValue] = useState('32000');

  // Google Sheets state
  const [sheetsConfig, setSheetsConfig] = useState<any>({
    sheet_url: '',
    sheet_name: 'Inbound Qualified Leads',
    auto_sync: 1,
    total_synced: 0,
  });
  const [sheetBuffer, setSheetBuffer] = useState<any[]>([]);
  const [syncLogs, setSyncLogs] = useState<any[]>([]);
  const [syncingSheets, setSyncingSheets] = useState(false);
  const [clearingData, setClearingData] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleClearAllData = async () => {
    try {
      setClearingData(true);
      const res = await authFetch('/api/settings/clear-all-data', {
        method: 'POST',
      });
      if (res.ok) {
        setConfirmClear(false);
        showToast('All CRM records and leads wiped clean.');
        // Refresh local integration buffers
        fetchWebsiteInquiries();
        fetchSheetsData();
      } else {
        showToast('Failed to reset data.');
      }
    } catch (e) {
      console.error(e);
      showToast('Error resetting data.');
    } finally {
      setClearingData(false);
    }
  };

  // Fetch Automations
  const fetchAutomations = async () => {
    try {
      const res = await authFetch('/api/automations/rules');
      if (res.ok) {
        const data = await res.json();
        setRules(data.rules || []);
      }
      const logsRes = await authFetch('/api/automations/logs');
      if (logsRes.ok) {
        const lData = await logsRes.json();
        setAutoLogs(lData.logs || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Fetch Website Inquiries
  const fetchWebsiteInquiries = async () => {
    try {
      const res = await authFetch('/api/integrations/website-inquiries');
      if (res.ok) {
        const data = await res.json();
        setInquiries(data.inquiries || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Fetch Google Sheets Data
  const fetchSheetsData = async () => {
    try {
      const res = await authFetch('/api/integrations/google-sheets');
      if (res.ok) {
        const data = await res.json();
        if (data.config) setSheetsConfig(data.config);
        setSheetBuffer(data.buffer || []);
        setSyncLogs(data.logs || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchAutomations();
    fetchWebsiteInquiries();
    fetchSheetsData();
  }, []);

  const handleToggleRule = async (ruleId: number, currentActive: number) => {
    try {
      const nextActive = currentActive ? 0 : 1;
      const res = await authFetch(`/api/automations/rules/${ruleId}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: nextActive }),
      });
      if (res.ok) {
        setRules((prev) =>
          prev.map((r) => (r.id === ruleId ? { ...r, is_active: nextActive } : r))
        );
        showToast(`Automation rule ${nextActive ? 'enabled' : 'disabled'}`);
      }
    } catch (e) {
      showToast('Error toggling rule');
    }
  };

  const handleTestAutomation = async () => {
    try {
      setTestingAuto(true);
      const res = await authFetch('/api/automations/test', {
        method: 'POST',
        body: JSON.stringify({ lead_id: 1, trigger_event: 'lead_created' }),
      });
      if (res.ok) {
        showToast('Test automation executed: task created & activity logged.');
        fetchAutomations();
      }
    } catch (e) {
      showToast('Failed to test automation');
    } finally {
      setTestingAuto(false);
    }
  };

  const handleSendTestInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setTestInquirySubmitting(true);
      const res = await fetch('/api/public/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: testName,
          email: testEmail,
          company: testCompany,
          message: testMessage,
          estimated_value: parseInt(testValue, 10) || 25000,
          region: 'West',
        }),
      });

      if (res.ok) {
        showToast('Inquiry received! Lead created with automated follow-up task.');
        fetchWebsiteInquiries();
      } else {
        showToast('Error submitting website inquiry');
      }
    } catch (e) {
      showToast('Network error submitting inquiry');
    } finally {
      setTestInquirySubmitting(false);
    }
  };

  const handleSyncSheetsNow = async () => {
    try {
      setSyncingSheets(true);
      const res = await authFetch('/api/integrations/google-sheets/sync', {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        showToast(
          data.newLeadsCreated > 0
            ? `Sync completed: Ingested ${data.newLeadsCreated} leads with automated tasks!`
            : 'Sync check complete: All sheet rows are up-to-date.'
        );
        fetchSheetsData();
      }
    } catch (e) {
      showToast('Error synchronizing Google Sheets');
    } finally {
      setSyncingSheets(false);
    }
  };

  // Save Google Sheets config
  const handleSaveSheetsConfig = async () => {
    try {
      const res = await authFetch('/api/integrations/google-sheets/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheet_url: sheetsConfig.sheet_url,
          sheet_name: sheetsConfig.sheet_name,
          worksheet_name: sheetsConfig.worksheet_name,
        }),
      });
      if (res.ok) {
        showToast('Google Sheet connection settings saved!');
        fetchSheetsData();
      } else {
        showToast('Failed to save settings');
      }
    } catch (e) {
      showToast('Error saving settings');
    }
  };

  const embedSnippet = `<form action="${window.location.origin}/api/public/inquiry" method="POST">\n  <input type="text" name="name" placeholder="Your Name" required />\n  <input type="email" name="email" placeholder="Work Email" required />\n  <input type="text" name="company" placeholder="Company" />\n  <textarea name="message" placeholder="Project details"></textarea>\n  <button type="submit">Submit Inquiry</button>\n</form>`;

  const copyEmbedCode = () => {
    navigator.clipboard.writeText(embedSnippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Toast feedback */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">CRM Settings & Integrations</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Configure automated workflows, website inquiry ingestion, and Google Sheets lead sync.
        </p>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('automations')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'automations'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Zap className="h-4 w-4" />
          <span>Automations Engine</span>
        </button>

        <button
          onClick={() => setActiveTab('website')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'website'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Globe className="h-4 w-4" />
          <span>Website Integration</span>
        </button>

        <button
          onClick={() => setActiveTab('sheets')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'sheets'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Google Sheets Sync</span>
        </button>

        <button
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'general'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span>General</span>
        </button>
      </div>

      {/* TAB 1: AUTOMATIONS */}
      {activeTab === 'automations' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Active Automation Rules</h2>
                <p className="text-xs text-slate-500">
                  Automations handle creating tasks, reminders, status changes, and logging activities.
                </p>
              </div>

              <button
                onClick={handleTestAutomation}
                disabled={testingAuto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
              >
                <Play className={`h-3.5 w-3.5 text-indigo-600 ${testingAuto ? 'animate-spin' : ''}`} />
                <span>{testingAuto ? 'Testing...' : 'Test Automation Run'}</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {rules.map((rule) => (
                <div key={rule.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-900">{rule.name}</h4>
                      <span className="text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                        {rule.trigger_event}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {rule.description}
                    </p>
                  </div>

                  <button
                    onClick={() => handleToggleRule(rule.id, rule.is_active)}
                    className={`shrink-0 relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      rule.is_active ? 'bg-indigo-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        rule.is_active ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Automation Execution Log */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">Automation Execution Log</h3>
            <p className="text-xs text-slate-500 mb-4">
              Live audit trail of tasks automatically scheduled and activities logged.
            </p>

            {autoLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No automations logged yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {autoLogs.slice(0, 8).map((log) => (
                  <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span className="font-semibold text-slate-800">{log.rule_name}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-600">{log.action_taken}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {log.created_at ? new Date(log.created_at).toLocaleTimeString() : 'Recent'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: WEBSITE INTEGRATION */}
      {activeTab === 'website' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Live Interactive Tester */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Website Inquiry Form Simulator</h3>
                  <p className="text-xs text-slate-500">
                    Submit an inquiry as a prospective client to verify real-time CRM ingestion.
                  </p>
                </div>
                <Globe className="h-4 w-4 text-indigo-600" />
              </div>

              <form onSubmit={handleSendTestInquiry} className="space-y-3 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Contact Name</label>
                  <input
                    type="text"
                    required
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Work Email</label>
                  <input
                    type="email"
                    required
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Company</label>
                    <input
                      type="text"
                      value={testCompany}
                      onChange={(e) => setTestCompany(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-hidden focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Estimated Budget ($)</label>
                    <input
                      type="number"
                      value={testValue}
                      onChange={(e) => setTestValue(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Project / Inquiry Message</label>
                  <textarea
                    rows={2}
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-hidden focus:border-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={testInquirySubmitting}
                  className="w-full mt-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-xs"
                >
                  {testInquirySubmitting ? 'Sending inquiry...' : 'Submit Inquiry to CRM'}
                </button>
              </form>
            </div>

            {/* Embed Snippet & Webhook Endpoint */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Website Embed Snippet & Webhook</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Drop this standard HTML form into any landing page or call the webhook directly.
                </p>

                <div className="mt-4 rounded-lg bg-slate-900 p-3 text-[11px] font-mono text-slate-200 overflow-x-auto relative">
                  <button
                    onClick={copyEmbedCode}
                    className="absolute top-2 right-2 rounded bg-slate-800 p-1.5 text-slate-300 hover:text-white"
                    title="Copy snippet"
                  >
                    {copiedSnippet ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <pre className="whitespace-pre-wrap">{embedSnippet}</pre>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800">Endpoint:</span>
                    <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono text-[11px]">
                      POST /api/public/inquiry
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800">Automations:</span>
                    <span>Creates lead + 24h follow-up task + notifications automatically</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Inquiries Received: {inquiries.length}</span>
                <span className="font-semibold text-emerald-600 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Webhook Live & Ready</span>
                </span>
              </div>
            </div>
          </div>

          {/* Inquiries Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">Recent Website Inquiries</h3>
            <p className="text-xs text-slate-500 mb-4">Inquiries captured directly through the website integration</p>

            {inquiries.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No inquiries received through website integration yet. Try sending one above!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="pb-2 font-semibold">Lead Name</th>
                      <th className="pb-2 font-semibold">Company</th>
                      <th className="pb-2 font-semibold">Email</th>
                      <th className="pb-2 font-semibold">Value</th>
                      <th className="pb-2 font-semibold">Assigned Rep</th>
                      <th className="pb-2 font-semibold text-right">Received At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inquiries.map((inq: any) => (
                      <tr key={inq.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 font-semibold text-slate-900">{inq.name}</td>
                        <td className="py-2.5 text-slate-600">{inq.company || '—'}</td>
                        <td className="py-2.5 text-slate-600 font-mono text-[11px]">{inq.email}</td>
                        <td className="py-2.5 font-semibold text-slate-900">
                          ${Number(inq.estimated_value || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 text-slate-600">{inq.assigned_to_name || 'Unassigned'}</td>
                        <td className="py-2.5 text-right text-slate-400 text-[11px]">
                          {inq.created_at ? new Date(inq.created_at).toLocaleDateString() : 'Today'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GOOGLE SHEETS */}
      {activeTab === 'sheets' && (
        <div className="space-y-6">
          {/* Google Sheets Sync Settings */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Google Sheet Connection</h3>
                <p className="text-xs text-slate-500">
                  CRM syncs qualified prospect leads directly from your linked Google Sheet.
                </p>
              </div>
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 text-xs">
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700">Google Sheet URL</label>
                <input
                  type="text"
                  value={sheetsConfig.sheet_url || ''}
                  onChange={(e) => setSheetsConfig({ ...sheetsConfig, sheet_url: e.target.value })}
                  placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-[11px] text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Spreadsheet Name</label>
                <input
                  type="text"
                  value={sheetsConfig.sheet_name || 'Leads'}
                  onChange={(e) => setSheetsConfig({ ...sheetsConfig, sheet_name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-[11px] text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Worksheet Tab</label>
                <div className="flex gap-2 items-center mt-1">
                  <input
                    type="text"
                    value={sheetsConfig.worksheet_name || 'sheet 1'}
                    onChange={(e) => setSheetsConfig({ ...sheetsConfig, worksheet_name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-[11px] text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={handleSaveSheetsConfig}
                      className="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-semibold text-white hover:bg-slate-800 shadow-2xs"
                    >
                      Save
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Admin Toggle for Agent Leads Menu */}
            {user?.role === 'admin' && (
              <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">Agent Leads Menu Visibility</span>
                    <span className="rounded bg-indigo-100 text-indigo-700 text-[10px] font-bold px-1.5 py-0.2">
                      Admin Only
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    When enabled, the dedicated "Agent Leads" workspace is visible in the sidebar to review and promote leads from worksheet "sheet 1".
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const nextState = !sheetsConfig.show_agent_leads_menu;
                    try {
                      const res = await authFetch('/api/integrations/google-sheets/toggle-menu', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ show: nextState }),
                      });
                      if (res.ok) {
                        setSheetsConfig((prev: any) => ({ ...prev, show_agent_leads_menu: nextState ? 1 : 0 }));
                        localStorage.setItem('leadtrack_show_agent_leads_menu', String(nextState));
                        showToast(nextState ? 'Agent Leads menu activated in sidebar' : 'Agent Leads menu hidden from sidebar');
                        // Trigger custom storage event for instant UI update
                        window.dispatchEvent(new Event('storage'));
                      }
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    sheetsConfig.show_agent_leads_menu
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${sheetsConfig.show_agent_leads_menu ? 'bg-white' : 'bg-slate-400'}`} />
                  <span>{sheetsConfig.show_agent_leads_menu ? 'Menu Visible in Sidebar' : 'Menu Hidden (Click to Enable)'}</span>
                </button>
              </div>
            )}

            <div className="mt-5 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span>
                  Total Rows Synced: <strong className="text-slate-900">{sheetsConfig.total_synced}</strong>
                </span>
                <span>•</span>
                <span>
                  Last sync: {sheetsConfig.last_synced_at ? new Date(sheetsConfig.last_synced_at).toLocaleTimeString() : 'Never'}
                </span>
              </div>

              <button
                onClick={handleSyncSheetsNow}
                disabled={syncingSheets}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingSheets ? 'animate-spin' : ''}`} />
                <span>{syncingSheets ? 'Syncing...' : 'Sync from Sheet Now'}</span>
              </button>
            </div>
          </div>

          {/* Live Google Sheet Buffer Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Google Sheet Live Rows</h3>
                <p className="text-xs text-slate-500">Rows from your Google Sheet ready to be synced into CRM leads</p>
              </div>
              <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                {sheetBuffer.length} Rows in Sheet
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="pb-2 font-semibold">Prospect Name</th>
                    <th className="pb-2 font-semibold">Company</th>
                    <th className="pb-2 font-semibold">Title</th>
                    <th className="pb-2 font-semibold">Email</th>
                    <th className="pb-2 font-semibold">Deal Size</th>
                    <th className="pb-2 font-semibold text-right">Sync Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sheetBuffer.map((row: any) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 font-semibold text-slate-900">{row.name}</td>
                      <td className="py-2.5 text-slate-600">{row.company}</td>
                      <td className="py-2.5 text-slate-500">{row.role_title || 'Decision Maker'}</td>
                      <td className="py-2.5 font-mono text-[11px] text-slate-600">{row.email}</td>
                      <td className="py-2.5 font-semibold text-slate-900">
                        ${Number(row.estimated_value || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right">
                        {row.synced ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                            <Check className="h-3 w-3" />
                            <span>Synced to CRM</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
                            <Clock className="h-3 w-3" />
                            <span>Pending Sync</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GENERAL */}
      {activeTab === 'general' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs max-w-xl space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Workspace & Profile</h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700">Organization Name</label>
              <input
                type="text"
                readOnly
                value="LeadTrack Global Enterprise"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Signed-in User</label>
              <input
                type="text"
                readOnly
                value={`${user?.name} (${user?.role})`}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Default Currency</label>
              <input
                type="text"
                readOnly
                value="USD ($)"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
              />
            </div>
          </div>

          {/* Danger Zone: Data Reset */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider">Danger Zone</h4>
            <p className="text-xs text-slate-500 mt-1">
              Delete all CRM business records (leads, companies, contacts, tasks, proposals, and activity logs).
            </p>

            <div className="mt-3">
              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleClearAllData}
                    disabled={clearingData}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{clearingData ? 'Deleting...' : 'Yes, Permanently Delete All Data'}</span>
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 hover:text-rose-800 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete All CRM Data</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
