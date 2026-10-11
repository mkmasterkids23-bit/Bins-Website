import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  RefreshCw,
  Plus,
  CheckCircle2,
  ExternalLink,
  Search,
  Filter,
  Trash2,
  DollarSign,
  MapPin,
  Mail,
  Phone,
  Building2,
  EyeOff,
  ArrowRight,
  ArrowUpRight,
  Clock,
  X,
  Globe,
  Calendar,
  Tag,
  FileText,
  UploadCloud,
  Check,
  ChevronRight,
  Info,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AgentLeadRow, GoogleSheetsSyncConfig, LeadRegion } from '../types';

interface AgentLeadsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
  onToggleMenu?: (show: boolean) => Promise<void>;
}

export const AgentLeadsPage: React.FC<AgentLeadsPageProps> = ({ onNavigate, onToggleMenu }) => {
  const { token, user } = useAuth();
  const [config, setConfig] = useState<GoogleSheetsSyncConfig | null>(null);
  const [bufferRows, setBufferRows] = useState<AgentLeadRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [showSelectionAnalysis, setShowSelectionAnalysis] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [markFilter, setMarkFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showHideConfirm, setShowHideConfirm] = useState<boolean>(false);
  const [selectedLeadDetail, setSelectedLeadDetail] = useState<AgentLeadRow | null>(null);
  const [csvText, setCsvText] = useState<string>('');
  const [importing, setImporting] = useState<boolean>(false);

  // New Lead Form State matching the sheet structure
  const [newLead, setNewLead] = useState({
    sheet_row_id: '',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    name: '',
    contact_source: '',
    main_features: '',
    mark_lead: 'Qualified',
    estimated_value: 35000,
    email: '',
    phone: '',
    company: '',
    role_title: '',
    industry: 'Healthcare / Dental',
    region: 'Other' as LeadRegion,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchSheetsData = async () => {
    try {
      setLoading(true);
      // First, fetch any new rows directly from the connected Google Sheet
      try {
        await fetch('/api/integrations/google-sheets/fetch-sheet', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (_) {}
      // Then load the updated buffer
      const res = await fetch('/api/integrations/google-sheets', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        setBufferRows(data.buffer || []);
      }
    } catch (err) {
      console.error('Failed to load Google Sheets agent leads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSheetsData();
    // Auto-refresh every 30 seconds to pick up new sheet rows
    const interval = setInterval(() => {
      fetchSheetsData();
    }, 30000);
    return () => clearInterval(interval);
  }, [token]);

  // Sync selected or single lead into CRM pipeline ("Add to Leads to Work On")
  const handleAddToWorkOn = async (rowIds?: number[]) => {
    try {
      setSyncing(true);
      const res = await fetch('/api/integrations/google-sheets/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ row_ids: rowIds }),
      });

      if (res.ok) {
        const data = await res.json();
        const count = data.newLeadsCreated || (rowIds ? rowIds.length : 0);
        // "Add to Work On" must land in Final Leads, not just the main
        // pipeline. The sync response carries the CRM ids of every row it
        // created, so flag each one final in the same action.
        const createdIds: number[] = Array.isArray(data.leads)
          ? data.leads.map((l: any) => Number(l?.id)).filter((id: number) => Number.isSafeInteger(id) && id > 0)
          : [];
        if (createdIds.length > 0) {
          await Promise.all(
            createdIds.map((id) =>
              fetch(`/api/leads/${id}/final`, {
                method: 'PATCH',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ is_final: true }),
              })
            )
          );
        }
        showToast(`Successfully added ${count} lead(s) to Work On (Final Leads)!`);
        setSelectedIds([]);
        await fetchSheetsData();
      } else {
        showToast('Error synchronizing leads to CRM.');
      }
    } catch (err) {
      console.error('Sync error:', err);
      showToast('Network error during synchronization.');
    } finally {
      setSyncing(false);
    }
  };

  // Add new lead directly to Google Sheet "Leads" / worksheet "sheet 1"
  const handleCreateSheetLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLead.name) {
      showToast('Name is required.');
      return;
    }

    try {
      const res = await fetch('/api/integrations/google-sheets/add-row', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newLead),
      });

      if (res.ok) {
        showToast('New lead added to Google Sheet "Leads" (worksheet "sheet 1")!');
        setShowAddModal(false);
        setNewLead({
          sheet_row_id: '',
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          name: '',
          contact_source: '',
          main_features: '',
          mark_lead: 'Qualified',
          estimated_value: 35000,
          email: '',
          phone: '',
          company: '',
          role_title: '',
          industry: 'Healthcare / Dental',
          region: 'Other',
        });
        await fetchSheetsData();
      } else {
        showToast('Failed to insert lead into Google Sheet.');
      }
    } catch (err) {
      showToast('Network error adding sheet lead.');
    }
  };

  // Batch paste / CSV import
  const handleBatchImport = async () => {
    if (!csvText.trim()) {
      showToast('Please paste data to import.');
      return;
    }

    setImporting(true);
    try {
      const lines = csvText.trim().split(/\r?\n/);
      let startIndex = 0;
      const firstLower = lines[0].toLowerCase();
      if (
        firstLower.includes('name') ||
        firstLower.includes('contact source') ||
        firstLower.includes('main features') ||
        firstLower.includes('mark lead') ||
        firstLower.startsWith('id')
      ) {
        startIndex = 1;
      }

      const rowsToImport = [];
      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const isTab = line.includes('\t');
        let parts: string[] = [];
        if (isTab) {
          parts = line.split('\t').map((p) => p.trim().replace(/^["']|["']$/g, ''));
        } else {
          // simple CSV split with quote handling
          const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
          parts = matches ? matches.map((m) => m.replace(/^"|"$/g, '').trim()) : line.split(',').map((s) => s.trim());
        }

        if (parts.length >= 2) {
          rowsToImport.push({
            sheet_row_id: parts[0] || `${Date.now()}-${i}`,
            date: parts[1] || 'Sep 20, 2026',
            name: parts[2] || parts[0],
            contact_source: parts[3] || '',
            main_features: parts[4] || '',
            mark_lead: parts[5] || 'Qualified',
          });
        }
      }

      if (rowsToImport.length === 0) {
        showToast('No valid rows found to import.');
        setImporting(false);
        return;
      }

      const res = await fetch('/api/integrations/google-sheets/import-rows', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rows: rowsToImport }),
      });

      if (res.ok) {
        const data = await res.json();
        showToast(`Successfully imported ${data.count} row(s) to worksheet "sheet 1"!`);
        setShowImportModal(false);
        setCsvText('');
        await fetchSheetsData();
      } else {
        showToast('Import failed.');
      }
    } catch (e) {
      showToast('Error parsing import data.');
    } finally {
      setImporting(false);
    }
  };

  // Delete a lead from the Agent Leads menu. The server also removes the row
  // from the connected Google Sheet.
  const handleDeleteRow = async (id: number) => {
    if (!confirm('Delete this lead? It will be removed from the Agent Leads menu AND from the Google Sheet.')) return;
    try {
      const res = await fetch(`/api/integrations/google-sheets/buffer/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const sheetNote =
          data?.googleSheets?.deleted === true
            ? ' Also deleted from Google Sheets.'
            : data?.googleSheets?.attempted === false
              ? ' Note: Google Sheets write-back is not configured, so the sheet row still exists and will stay hidden.'
              : '';
        showToast((data?.message || 'Lead removed.') + sheetNote);
        setBufferRows((prev) => prev.filter((r) => r.id !== id));
        setSelectedIds((prev) => prev.filter((item) => item !== id));
      }
    } catch (err) {
      showToast('Failed to delete row.');
    }
  };

  // Toggle selection
  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Bulk delete the selected buffer rows (removes them from the sheet too).
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected lead(s)? They will be removed from the Agent Leads menu AND from the Google Sheet.`)) return;
    setDeleting(true);
    try {
      const results = await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/integrations/google-sheets/buffer/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })
        )
      );
      const okCount = results.filter((r) => r.ok).length;
      setBufferRows((prev) => prev.filter((r) => !selectedIds.includes(r.id)));
      setSelectedIds([]);
      showToast(okCount > 0 ? `${okCount} lead(s) deleted.` : 'Failed to delete selected leads.');
    } catch (err) {
      showToast('Network error during bulk delete.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectAll = (filtered: AgentLeadRow[]) => {
    const unsyncedFiltered = filtered.filter((r) => r.synced === 0);
    const allSelected = unsyncedFiltered.length > 0 && unsyncedFiltered.every((r) => selectedIds.includes(r.id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !unsyncedFiltered.some((r) => r.id === id)));
    } else {
      const newIds = Array.from(new Set([...selectedIds, ...unsyncedFiltered.map((r) => r.id)]));
      setSelectedIds(newIds);
    }
  };

  // Helper to extract or display URLs / contact details
  const renderContactSource = (text?: string) => {
    if (!text) return <span className="text-slate-400 dark:text-slate-500 italic">None specified</span>;

    // Detect website url
    const urlMatch = text.match(/(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/i);
    const phoneMatch = text.match(/(\+?\d[\d\s-]{7,}\d)/);
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);

    return (
      <div className="flex flex-col gap-1 text-[11px]">
        {urlMatch && (
          <a
            href={urlMatch[0].startsWith('http') ? urlMatch[0] : `https://${urlMatch[0]}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 hover:underline max-w-[200px] truncate"
            title={urlMatch[0]}
          >
            <Globe className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
            <span className="truncate">{urlMatch[0]}</span>
            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" />
          </a>
        )}
        {phoneMatch && (
          <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
            <Phone className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
            <span>{phoneMatch[0]}</span>
          </span>
        )}
        {emailMatch && (
          <a
            href={`mailto:${emailMatch[0]}`}
            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 truncate"
          >
            <Mail className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
            <span className="truncate">{emailMatch[0]}</span>
          </a>
        )}
        {!urlMatch && !phoneMatch && !emailMatch && (
          <span className="text-slate-700 dark:text-slate-200 line-clamp-2" title={text}>
            {text}
          </span>
        )}
      </div>
    );
  };

  // Filter leads
  const filteredRows = bufferRows.filter((row) => {
    const matchesSearch =
      (row.name && row.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (row.sheet_row_id && row.sheet_row_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (row.contact_source && row.contact_source.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (row.main_features && row.main_features.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (row.email && row.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (row.company && row.company.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesMark =
      markFilter === 'all' ||
      (row.mark_lead && row.mark_lead.toLowerCase() === markFilter.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'unsynced' && row.synced === 0) ||
      (statusFilter === 'synced' && row.synced === 1);

    return matchesSearch && matchesMark && matchesStatus;
  });

  const pendingCount = bufferRows.filter((r) => r.synced === 0).length;
  const syncedCount = bufferRows.filter((r) => r.synced === 1).length;
  const totalValue = bufferRows.reduce((acc, curr) => acc + (curr.estimated_value || 0), 0);

  // The selected subset used by the "Analyze selection" panel.
  const selectedRows = bufferRows.filter((r) => selectedIds.includes(r.id));

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & Google Sheet Connection Ribbon */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Agent Leads</h1>
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Google Sheet: <strong>{config?.sheet_name || 'Leads'}</strong></span>
              <span className="text-emerald-400">/</span>
              <span>Worksheet: <strong>{config?.worksheet_name || 'sheet 1'}</strong></span>
            </div>
            <span className="rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Admin Exclusive
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            Live inbound agent leads captured from spreadsheet <strong>"{config?.sheet_name || 'Leads'}"</strong>, worksheet <strong>"{config?.worksheet_name || 'sheet 1'}"</strong>. Review prospective deals and add them directly into your active CRM pipeline to work on.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleAddToWorkOn(selectedIds.length > 0 ? selectedIds : undefined)}
            disabled={syncing || (selectedIds.length === 0 && pendingCount === 0)}
            id="agent-leads-add-work-on-btn"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-all shadow-2xs ${
              syncing || (selectedIds.length === 0 && pendingCount === 0)
                ? 'bg-slate-300 cursor-not-allowed text-slate-500'
                : 'bg-emerald-600 hover:bg-emerald-700 active:scale-98'
            }`}
            title="Import selected sheet leads into active CRM leads"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>
              {selectedIds.length > 0
                ? `Add Selected (${selectedIds.length}) to Leads to Work On`
                : pendingCount > 0
                ? `Add All (${pendingCount}) to Leads to Work On`
                : 'All Leads Added to Work On'}
            </span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            id="agent-leads-new-row-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <Plus className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span>Add Sheet Lead</span>
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            id="agent-leads-import-csv-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            title="Paste CSV or Google Sheet rows directly"
          >
            <UploadCloud className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span>Paste / Import Rows</span>
          </button>

          <button
            onClick={fetchSheetsData}
            disabled={loading}
            id="agent-leads-refresh-btn"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            title="Refresh Google Sheet Leads"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>

          {config?.sheet_url && (
            <a
              href={config.sheet_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
              title="Open Spreadsheet in Google Sheets"
            >
              <ExternalLink className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              <span className="hidden sm:inline">Open Sheet</span>
            </a>
          )}

          {/* Option to hide menu if done working */}
          {onToggleMenu && (
            <button
              onClick={() => setShowHideConfirm(true)}
              id="agent-leads-hide-menu-btn"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
              title="Hide Agent Leads Menu from Sidebar"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hide Menu</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Modal to Hide Menu */}
      {showHideConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <EyeOff className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Hide Agent Leads Menu?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This will remove the "Agent Leads" item from the left sidebar until you add it back from the Leads page.
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 border border-slate-200 dark:border-slate-700">
              Your Google Sheet connection to <strong>"Leads"</strong> (worksheet <strong>"sheet 1"</strong>) and all lead data will remain completely intact.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowHideConfirm(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setShowHideConfirm(false);
                  if (onToggleMenu) {
                    await onToggleMenu(false);
                    onNavigate('leads');
                  }
                }}
                className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
              >
                Confirm & Hide Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Google Sheet Rows</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{bufferRows.length}</span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">worksheet "sheet 1"</span>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/40 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-800 dark:text-amber-200">Pending to Work On</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-900">{pendingCount}</span>
            <span className="text-[11px] text-amber-700 dark:text-amber-300">Ready to assign & work</span>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/40 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-800 dark:text-emerald-200">Active in CRM Pipeline</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-900">{syncedCount}</span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300">Inbound leads converted</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Sheet Pipeline Value</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <DollarSign className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">${totalValue.toLocaleString()}</span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">Total potential</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, Name, Contact, or Features..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            <span className="text-[11px] font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All ({bufferRows.length})</option>
              <option value="unsynced">Ready to Work On ({pendingCount})</option>
              <option value="synced">Active in CRM ({syncedCount})</option>
            </select>
          </div>

          {/* Mark Lead Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Tag className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            <span className="text-[11px] font-medium">Mark:</span>
            <select
              value={markFilter}
              onChange={(e) => setMarkFilter(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Marks</option>
              <option value="Qualified">Qualified</option>
              <option value="Warm Lead">Warm Lead</option>
            </select>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {selectedIds.length} selected
              </span>
              <button
                onClick={() => setShowSelectionAnalysis((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 shadow-2xs"
                title="Show cards & breakdown of only the selected leads"
              >
                <BarChart3 className="h-3 w-3" />
                {showSelectionAnalysis ? 'Hide analysis' : 'Analyze selection'}
              </button>
              <button
                onClick={() => handleAddToWorkOn(selectedIds)}
                disabled={syncing}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 shadow-2xs disabled:opacity-50"
              >
                <span>Add ({selectedIds.length}) to Work On</span>
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 shadow-2xs disabled:opacity-50"
                title="Delete all selected leads (removes them from the Google Sheet too)"
              >
                <Trash2 className="h-3 w-3" />
                {deleting ? 'Deleting…' : 'Delete selected'}
              </button>
              <button
                onClick={() => { setSelectedIds([]); setShowSelectionAnalysis(false); }}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Analysis of ONLY the selected agent leads. */}
      {showSelectionAnalysis && selectedIds.length > 0 && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900 p-4 shadow-2xs space-y-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Selection analysis · {selectedRows.length} lead{selectedRows.length === 1 ? '' : 's'}
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 p-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Selected</span>
              <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{selectedRows.length}</div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 p-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Est. value</span>
              <div className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-300">
                ${selectedRows.reduce((a, r) => a + (r.estimated_value || 0), 0).toLocaleString()}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 p-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Qualified</span>
              <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {selectedRows.filter((r) => (r.mark_lead || '').toLowerCase().includes('qualified')).length}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 p-3">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Ready to work on</span>
              <div className="mt-1 text-xl font-bold text-amber-700 dark:text-amber-300">
                {selectedRows.filter((r) => r.synced === 0).length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Leads Table displaying user's columns: ID, Date, Name, Contact Source, Main Features, Mark Lead */}
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/75 text-[11px] font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              <tr>
                <th className="w-10 px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={
                      filteredRows.filter((r) => r.synced === 0).length > 0 &&
                      filteredRows
                        .filter((r) => r.synced === 0)
                        .every((r) => selectedIds.includes(r.id))
                    }
                    onChange={() => toggleSelectAll(filteredRows)}
                    className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500"
                    title="Select all pending leads"
                  />
                </th>
                <th className="w-24 px-3 py-3">ID & Date</th>
                <th className="px-4 py-3 min-w-[180px]">Name</th>
                <th className="px-4 py-3 min-w-[200px]">Contact Source</th>
                <th className="px-4 py-3 min-w-[260px]">Main Features</th>
                <th className="w-28 px-3 py-3">Mark Lead</th>
                <th className="w-32 px-3 py-3">Pipeline Status</th>
                <th className="w-32 px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="h-5 w-5 animate-spin text-emerald-600 dark:text-emerald-400" />
                      <span>Reading Google Sheet "Leads", worksheet "sheet 1"...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileSpreadsheet className="h-8 w-8 text-slate-300" />
                      <p className="font-semibold text-slate-700 dark:text-slate-200">No leads found in this view</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 max-w-md">
                        Try adjusting your search query or filters, or add a new prospective client directly to worksheet "sheet 1".
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => setShowAddModal(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Sheet Lead</span>
                        </button>
                        <button
                          onClick={() => setShowImportModal(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          <span>Import Rows</span>
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isSelected = selectedIds.includes(row.id);
                  const isSynced = row.synced === 1;
                  const isQualified = (row.mark_lead || '').toLowerCase().includes('qualified');

                  return (
                    <tr
                      key={row.id}
                      className={`group transition-colors ${
                        isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="px-3 py-3 text-center">
                        {!isSynced ? (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(row.id)}
                            className="rounded border-slate-300 dark:border-slate-600 text-emerald-600 dark:text-emerald-400 focus:ring-emerald-500"
                          />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mx-auto" title="Already added to CRM" />
                        )}
                      </td>

                      {/* ID & Date */}
                      <td className="px-3 py-3">
                        <div className="font-mono font-semibold text-slate-800 dark:text-slate-100 text-[11px]">
                          {row.sheet_row_id || `#${row.id}`}
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                          <Calendar className="h-2.5 w-2.5" />
                          <span>{row.date || 'Sep 20, 2026'}</span>
                        </div>
                      </td>

                      {/* Name / Business */}
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                          {row.name}
                        </div>
                        {row.company && row.company !== row.name && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                            <Building2 className="h-3 w-3 text-slate-400 dark:text-slate-500 shrink-0" />
                            <span>{row.company}</span>
                          </div>
                        )}
                      </td>

                      {/* Contact Source */}
                      <td className="px-4 py-3">
                        {renderContactSource(row.contact_source)}
                      </td>

                      {/* Main Features */}
                      <td className="px-4 py-3">
                        <div
                          onClick={() => setSelectedLeadDetail(row)}
                          className="cursor-pointer group/feat hover:bg-slate-100/70 rounded p-1 -m-1 transition-colors"
                          title="Click to view full lead profile & features"
                        >
                          <p className="line-clamp-2 text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                            {row.main_features || row.message || 'No additional features specified in sheet.'}
                          </p>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium group-hover/feat:underline inline-flex items-center gap-0.5 mt-0.5">
                            <span>Details</span>
                            <ChevronRight className="h-2.5 w-2.5" />
                          </span>
                        </div>
                      </td>

                      {/* Mark Lead */}
                      <td className="px-3 py-3">
                        {row.mark_lead ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isQualified
                                ? 'bg-emerald-100 text-emerald-800 dark:text-emerald-200 border border-emerald-200'
                                : 'bg-amber-100 text-amber-800 dark:text-amber-200 border border-amber-200'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isQualified ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            <span>{row.mark_lead}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 text-[11px] italic">Unmarked</span>
                        )}
                      </td>

                      {/* Pipeline Status */}
                      <td className="px-3 py-3">
                        {isSynced ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            <span>Active in Leads</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                            <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                            <span>Ready to Work On</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-3 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isSynced ? (
                            <button
                              onClick={() => handleAddToWorkOn([row.id])}
                              disabled={syncing}
                              id={`add-lead-btn-${row.id}`}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs active:scale-95"
                              title="Add this lead to active pipeline to work on"
                            >
                              <span>Add to Work On</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          ) : (
                            <button
                              onClick={() => onNavigate('leads')}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                              title="View in CRM Leads Pipeline"
                            >
                              <span>View in Leads</span>
                              <ArrowUpRight className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedLeadDetail(row)}
                            className="rounded p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            title="Inspect complete sheet record"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteRow(row.id)}
                            className="rounded p-1 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                            title="Delete from sheet buffer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              Connected to spreadsheet <strong>"{config?.sheet_name || 'Leads'}"</strong> • Worksheet <strong>"{config?.worksheet_name || 'sheet 1'}"</strong>
            </span>
          </div>
          <div className="mt-2 sm:mt-0">
            Showing {filteredRows.length} of {bufferRows.length} total sheet leads
          </div>
        </div>
      </div>

      {/* LEAD DETAIL MODAL / DRAWER */}
      {selectedLeadDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/80 dark:bg-slate-800/60 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                  {selectedLeadDetail.sheet_row_id || `#${selectedLeadDetail.id}`}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{selectedLeadDetail.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <span>Date: {selectedLeadDetail.date || 'Sep 20, 2026'}</span>
                    <span>•</span>
                    <span>Sheet: "{config?.sheet_name || 'Leads'}"</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedLeadDetail(null)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* Status & Mark Bar */}
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Mark Lead:</span>
                  <span className="font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full">
                    {selectedLeadDetail.mark_lead || 'Qualified'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Pipeline:</span>
                  {selectedLeadDetail.synced === 1 ? (
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Active in CRM
                    </span>
                  ) : (
                    <span className="text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Ready to Work On
                    </span>
                  )}
                </div>
              </div>

              {/* Contact Source Full */}
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Contact Source</span>
                </h4>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-mono text-[11px] whitespace-pre-wrap break-all">
                  {selectedLeadDetail.contact_source || 'No contact source recorded in Google Sheet.'}
                </div>
              </div>

              {/* Main Features Full */}
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Main Features & Profile</span>
                </h4>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap text-xs">
                  {selectedLeadDetail.main_features || selectedLeadDetail.message || 'No additional features provided.'}
                </div>
              </div>

              {/* Extracted Details */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-semibold">Email</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{selectedLeadDetail.email || 'Auto-parsed from text'}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-semibold">Phone</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{selectedLeadDetail.phone || 'Auto-parsed from text'}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-800/30 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedLeadDetail(null)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Close
              </button>

              {selectedLeadDetail.synced === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    handleAddToWorkOn([selectedLeadDetail.id]);
                    setSelectedLeadDetail(null);
                  }}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 shadow-2xs"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  <span>Add to Leads to Work On</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLeadDetail(null);
                    onNavigate('leads');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-2xs"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span>View in CRM Leads</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CSV / TAB SEPARATED BATCH IMPORT MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/80 dark:bg-slate-800/60 px-6 py-4">
              <div className="flex items-center gap-2">
                <UploadCloud className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Paste / Import Rows into Sheet 1
                </h3>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Paste rows copied directly from Google Sheet <strong>"Leads"</strong> (worksheet <strong>"sheet 1"</strong>). Supports Tab-delimited (copy-paste from spreadsheet cells) or CSV format.
              </p>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                Expected columns: <strong>ID | Date | Name | Contact Source | Main Features | Mark Lead</strong>
              </div>

              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={`1\tSep 20, 2026\tWassan Dental Specialty Center\thttps://wassandental.com\tSpecialized Dental Care\tQualified\n2\tSep 20, 2026\tSmile Dental Clinic\thttps://smiledental.com\tFull-mouth Rehabilitation\tQualified`}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 p-3 font-mono text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBatchImport}
                  disabled={importing || !csvText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 shadow-2xs disabled:bg-slate-300"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{importing ? 'Importing...' : 'Import to Sheet 1'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Lead to Google Sheet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-800/40 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Add Lead to Google Sheet "{config?.sheet_name || 'Leads'}"
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSheetLead} className="p-5 space-y-4">
              <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                New row will be inserted into worksheet <strong>"{config?.worksheet_name || 'sheet 1'}"</strong>. You can immediately review and add it to the active CRM leads pipeline.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Row ID
                  </label>
                  <input
                    type="text"
                    value={newLead.sheet_row_id}
                    onChange={(e) => setNewLead({ ...newLead, sheet_row_id: e.target.value })}
                    placeholder="e.g. 1, 2, or LEAD-001"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Date
                  </label>
                  <input
                    type="text"
                    value={newLead.date}
                    onChange={(e) => setNewLead({ ...newLead, date: e.target.value })}
                    placeholder="e.g. Sep 20, 2026"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Name / Clinic / Business Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newLead.name}
                    onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                    placeholder="e.g. Wassan Dental Specialty Center"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Contact Source (URL, Phone, Address)
                  </label>
                  <input
                    type="text"
                    value={newLead.contact_source}
                    onChange={(e) => setNewLead({ ...newLead, contact_source: e.target.value })}
                    placeholder="e.g. https://wassandental.com, +968 2458 3333"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Main Features
                  </label>
                  <textarea
                    rows={3}
                    value={newLead.main_features}
                    onChange={(e) => setNewLead({ ...newLead, main_features: e.target.value })}
                    placeholder="e.g. Specialized Dental Care, Orthodontics, Cosmetic Dentistry, Award-winning clinic..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Mark Lead
                  </label>
                  <select
                    value={newLead.mark_lead}
                    onChange={(e) => setNewLead({ ...newLead, mark_lead: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none bg-white dark:bg-slate-900"
                  >
                    <option value="Qualified">Qualified</option>
                    <option value="Warm Lead">Warm Lead</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Estimated Deal Value ($)
                  </label>
                  <input
                    type="number"
                    value={newLead.estimated_value}
                    onChange={(e) => setNewLead({ ...newLead, estimated_value: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 shadow-2xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Insert to Sheet 1</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
