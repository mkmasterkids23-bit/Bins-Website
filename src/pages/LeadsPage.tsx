import React, { useState, useEffect } from 'react';
import {
  Kanban as KanbanIcon,
  Table as TableIcon,
  Search,
  Filter,
  ArrowUpDown,
  Building,
  MapPin,
  Calendar,
  User,
  Plus,
  ArrowLeft,
  ArrowRight,
  Clock,
  Sparkles,
  CheckCircle2,
  DollarSign,
  Flame,
  Phone,
  Mail,
  Download,
  MessageSquare,
  FileSpreadsheet,
  Trash2,
  Star,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import { broadcastDataChanged, subscribeDataChanged, scopeMatches } from '../utils/liveSync';
import { Lead, LeadStatus, LeadRegion } from '../types';

import { AgentLeadsPage } from './AgentLeadsPage';
import DeletedLeadsPage from './DeletedLeadsPage';
import FinalLeadsPage from './FinalLeadsPage';

interface LeadsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
  initialEmployeeFilter?: string;
  initialSubTab?: 'leads' | 'agent-leads' | 'deleted-leads' | 'final-leads';
  onToggleAgentLeadsMenu?: (show: boolean) => Promise<void>;
}

type LeadsSubTab = 'leads' | 'agent-leads' | 'deleted-leads' | 'final-leads';

export const LeadsPage: React.FC<LeadsPageProps> = ({
  onNavigate,
  initialEmployeeFilter = 'all',
  initialSubTab = 'leads',
  onToggleAgentLeadsMenu,
}) => {
  const { user, authFetch } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Two chips at the top of the Leads menu: Deleted Leads and Agent Leads.
  const [subTab, setSubTab] = useState<LeadsSubTab>(initialSubTab);

  const [leads, setLeads] = useState<Lead[]>([]);
  // Live staff directory: the Representative filter reflects admin creates and
  // deletes immediately (no stale employee rows) via the `staff` broadcast.
  const { staff: employees } = useStaffDirectory();
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('table');
  const [sheetsPendingCount, setSheetsPendingCount] = useState<number>(0);

  // Bulk selection (admin): pick several leads to delete at once, or to view
  // the cards / status breakdown of only those selected leads.
  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);
  const [showSelectionAnalysis, setShowSelectionAnalysis] = useState<boolean>(false);
  const [bulkDeleting, setBulkDeleting] = useState<boolean>(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [employeeFilter, setEmployeeFilter] = useState<string>(initialEmployeeFilter);
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (isAdmin && employeeFilter !== 'all') params.set('employeeId', employeeFilter);
      if (regionFilter !== 'all') params.set('region', regionFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await authFetch(`/api/leads?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [statusFilter, employeeFilter, regionFilter]);

  // A reassignment or staff change in another view refreshes this list from the
  // DB, so the new handler shows here immediately.
  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) fetchLeads();
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [statusFilter, employeeFilter, regionFilter, authFetch, isAdmin]
  );

  useEffect(() => {
    if (
      employeeFilter !== 'all' &&
      employeeFilter !== 'unassigned' &&
      !employees.some((employee) => String(employee.id) === employeeFilter)
    ) {
      setEmployeeFilter('all');
    }
  }, [employeeFilter, employees]);

  // Fetch pending Google Sheets count for admin, and pull new rows from the sheet
  useEffect(() => {
    if (isAdmin) {
      // First, fetch any new rows from the connected Google Sheet
      authFetch('/api/integrations/google-sheets/fetch-sheet', { method: 'POST' })
        .catch(() => {})
        .then(() => authFetch('/api/integrations/google-sheets'))
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.pendingSyncCount !== undefined) {
            setSheetsPendingCount(data.pendingSyncCount);
          }
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleStatusChange = async (leadId: number, newStatus: LeadStatus) => {
    try {
      const res = await authFetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
        );
        showToast(`Lead status updated to ${newStatus}`);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handlePriorityChange = async (leadId: number, newPriority: 'High' | 'Medium' | 'Low') => {
    try {
      const res = await authFetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority }),
      });

      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) => (l.id === leadId ? { ...l, priority: newPriority } : l))
        );
        showToast(`Priority updated to ${newPriority}`);
      }
    } catch (err) {
      console.error('Failed to update priority:', err);
    }
  };

  const handleReassign = async (leadId: number, newAssignedTo: string) => {
    if (!isAdmin) return;
    try {
      const assignedVal = newAssignedTo === 'unassigned' ? null : Number(newAssignedTo);
      const res = await authFetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_to: assignedVal }),
      });

      if (res.ok) {
        const data = await res.json();
        setLeads((prev) =>
          prev.map((l) => (l.id === leadId ? data.lead : l))
        );
        showToast('Lead reassigned successfully');
        broadcastDataChanged('leads');
      }
    } catch (err) {
      console.error('Failed to reassign lead:', err);
    }
  };

  const handleDeleteLead = async (leadId: number, leadName: string) => {
    if (!isAdmin) return;
    if (!confirm(`Delete "${leadName}"? This will move it to Deleted Leads.`)) return;
    try {
      const res = await authFetch(`/api/leads/${leadId}`, { method: 'DELETE' });
      if (res.ok) {
        setLeads((prev) => prev.filter((l) => l.id !== leadId));
        setSelectedLeadIds((prev) => prev.filter((id) => id !== leadId));
        showToast(`"${leadName}" moved to Deleted Leads`);
      }
    } catch (err) {
      console.error('Failed to delete lead:', err);
    }
  };

  // ---- Bulk selection helpers (admin only) ----
  const toggleSelectLead = (leadId: number) => {
    setSelectedLeadIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const toggleSelectAllLeads = () => {
    const ids = filteredLeads.map((l) => l.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedLeadIds.includes(id));
    setSelectedLeadIds(allSelected ? [] : ids);
  };

  const clearSelection = () => {
    setSelectedLeadIds([]);
    setShowSelectionAnalysis(false);
  };

  const handleBulkDelete = async () => {
    if (!isAdmin || selectedLeadIds.length === 0) return;
    if (!confirm(`Delete ${selectedLeadIds.length} selected lead(s)? They will be moved to Deleted Leads.`)) return;
    setBulkDeleting(true);
    try {
      const results = await Promise.all(
        selectedLeadIds.map((id) => authFetch(`/api/leads/${id}`, { method: 'DELETE' }))
      );
      const okCount = results.filter((r) => r.ok).length;
      if (okCount > 0) {
        setLeads((prev) => prev.filter((l) => !selectedLeadIds.includes(l.id)));
        showToast(`${okCount} lead(s) moved to Deleted Leads`);
        broadcastDataChanged('leads');
      } else {
        showToast('Failed to delete selected leads');
      }
      clearSelection();
    } catch (err) {
      console.error('Bulk delete failed:', err);
      showToast('Network error during bulk delete');
    } finally {
      setBulkDeleting(false);
    }
  };

  // The selected subset used by the "Analyze selection" panel is derived after
  // `filteredLeads` below.

  // Toggle a lead into/out of Final Leads (admin only). The lead stays in
  // All Leads either way — the flag just controls the Final Leads tab.
  const [finalTogglingId, setFinalTogglingId] = useState<number | null>(null);
  const handleToggleFinal = async (leadId: number, leadName: string, makeFinal: boolean) => {
    if (!isAdmin) return;
    setFinalTogglingId(leadId);
    try {
      const res = await authFetch(`/api/leads/${leadId}/final`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_final: makeFinal }),
      });
      if (res.ok) {
        const data = await res.json();
        setLeads((prev) =>
          prev.map((l) => (l.id === leadId ? { ...l, ...data.lead } : l))
        );
        showToast(
          makeFinal
            ? `"${leadName}" added to Final Leads`
            : `"${leadName}" removed from Final Leads`
        );
        broadcastDataChanged('leads');
      } else {
        const data = await res.json().catch(() => null);
        showToast(data?.error || 'Failed to update Final Leads');
      }
    } catch (err) {
      console.error('Failed to toggle final lead:', err);
    } finally {
      setFinalTogglingId(null);
    }
  };

  const exportCSV = () => {
    if (leads.length === 0) return;
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Company', 'Region', 'Stage', 'Priority', 'Estimated Value', 'Website Types', 'Assignee', 'Created At'];
    const rows = leads.map((l) => [
      l.id,
      `"${l.name.replace(/"/g, '""')}"`,
      l.email,
      `"${l.phone || ''}"`,
      `"${(l.company || '').replace(/"/g, '""')}"`,
      l.region,
      l.status,
      l.priority || 'Medium',
      l.estimated_value || 15000,
      `"${(l.website_requirements || '').replace(/"/g, '""')}"`,
      `"${l.assigned_to_name || 'Unassigned'}"`,
      l.created_at,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `leads_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV export downloaded');
  };

  const statuses: LeadStatus[] = [
    'New',
    'Contacted',
    'Demo Scheduled',
    'Negotiation',
    'Closed Won',
    'Closed Lost',
  ];

  // Filter leads client-side by priority if active
  const filteredLeads = leads.filter((l) => {
    if (priorityFilter !== 'all') {
      return (l.priority || 'Medium') === priorityFilter;
    }
    return true;
  });

  const totalFilteredValue = filteredLeads.reduce(
    (acc, cur) => acc + (cur.status !== 'Closed Lost' ? (cur.estimated_value || 15000) : 0),
    0
  );

  const highPriorityTotal = filteredLeads.filter((l) => l.priority === 'High').length;

  // The selected subset used by the "Analyze selection" panel (derived here so
  // it can safely reference `filteredLeads`).
  const selectedLeads = filteredLeads.filter((l) => selectedLeadIds.includes(l.id));

  return (
    <div className="space-y-5">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Three chips at the top of the Leads menu (admin): Final Leads holds
          the admin-picked leads to work on, Deleted Leads shows everything
          that was moved to trash, Agent Leads shows the leads imported from
          the Google Sheet. Clicking the active chip — or "All Leads" —
          returns to the default pipeline view. */}
      {isAdmin && (
        <div className="flex flex-wrap items-center gap-1.5">
          <LeadChip
            active={subTab === 'final-leads'}
            onClick={() => setSubTab(subTab === 'final-leads' ? 'leads' : 'final-leads')}
            icon={<Star className="h-3.5 w-3.5" />}
            label="Final Leads"
          />
          <LeadChip
            active={subTab === 'deleted-leads'}
            onClick={() => setSubTab(subTab === 'deleted-leads' ? 'leads' : 'deleted-leads')}
            icon={<Trash2 className="h-3.5 w-3.5" />}
            label="Deleted Leads"
          />
          <LeadChip
            active={subTab === 'agent-leads'}
            onClick={() => setSubTab(subTab === 'agent-leads' ? 'leads' : 'agent-leads')}
            icon={<FileSpreadsheet className="h-3.5 w-3.5" />}
            label="Agent Leads"
            badge={sheetsPendingCount > 0 ? String(sheetsPendingCount) : 'sheet 1'}
          />
          {subTab !== 'leads' && (
            <button
              onClick={() => setSubTab('leads')}
              id="leads-back-to-all-btn"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:border-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
              title="Back to the main leads pipeline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Leads
            </button>
          )}
        </div>
      )}

      {/* The chip tabs mount their own full screens, so the main body below
          only renders for the default Leads tab. */}
      {subTab === 'agent-leads' && isAdmin && (
        <AgentLeadsPage onNavigate={onNavigate} onToggleMenu={onToggleAgentLeadsMenu} />
      )}
      {subTab === 'deleted-leads' && isAdmin && <DeletedLeadsPage onNavigate={onNavigate} />}
      {subTab === 'final-leads' && isAdmin && (
        <FinalLeadsPage onNavigate={onNavigate} onChanged={fetchLeads} />
      )}

      {subTab === 'leads' && (
      <>
      {/* Top Header & View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isAdmin ? 'All Inbound Leads & Pipeline' : 'My Territory Pipeline'}
            </h1>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {filteredLeads.length} Leads
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {isAdmin
              ? 'Real-time sales lifecycle tracking, territory distribution, and deal valuations.'
              : 'Assigned directly to you via automated territory routing rules.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('public-form')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-2xs"
            title="Open Client Details Intake Form"
            id="leads-add-client-btn"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Client Form</span>
          </button>

          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            title="Download CSV spreadsheet"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span>Export CSV</span>
          </button>

          {/* View mode toggle (Kanban vs Table) */}
          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-2xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              id="leads-view-kanban-btn"
            >
              <KanbanIcon className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              id="leads-view-table-btn"
            >
              <TableIcon className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pipeline Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Filtered Leads</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900 dark:text-white">{filteredLeads.length}</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">records</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pipeline Deal Value</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
              ${totalFilteredValue.toLocaleString()}
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">High Priority</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-rose-600 dark:text-rose-400">{highPriorityTotal}</span>
            <span className="text-[10px] text-rose-500 dark:text-rose-400">urgent accounts</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Avg Lead Value</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900 dark:text-white">
              ${filteredLeads.length > 0 ? Math.round(totalFilteredValue / filteredLeads.length).toLocaleString() : '0'}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs">
        {/* Search input */}
        <div className="relative min-w-[200px] flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 dark:text-slate-500">
            <Search className="h-3.5 w-3.5" />
          </div>
          <input
            type="text"
            id="leads-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or company..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-600 focus:outline-hidden focus:ring-1 focus:ring-indigo-100"
          />
        </div>

        {/* Priority Filter */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-medium">Priority:</span>
          <select
            id="leads-priority-filter"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1 px-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-600 focus:outline-hidden"
          >
            <option value="all">All Priorities</option>
            <option value="High">🔥 High Priority</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* Region Filter */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-medium">Region:</span>
          <select
            id="leads-region-filter"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1 px-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-600 focus:outline-hidden"
          >
            <option value="all">All Regions</option>
            <option value="West">West</option>
            <option value="East">East</option>
            <option value="North">North</option>
            <option value="South">South</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-medium">Stage:</span>
          <select
            id="leads-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1 px-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-600 focus:outline-hidden"
          >
            <option value="all">All Stages</option>
            {statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Admin Employee Filter */}
        {isAdmin && (
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-medium">Representative:</span>
            <select
              id="leads-employee-filter"
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1 px-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-600 focus:outline-hidden"
            >
              <option value="all">All Team Members</option>
              <option value="unassigned">⚠️ Unassigned Only</option>
              {employees.map((emp) => (
                <option key={emp.id} value={String(emp.id)}>
                  {emp.role === 'admin' ? '⭐ ' : ''}{emp.name} ({emp.email}) — {emp.role}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Bulk selection toolbar (admin) — appears once leads are checked. */}
      {isAdmin && subTab === 'leads' && selectedLeadIds.length > 0 && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-4 py-2.5 shadow-sm">
          <span className="text-xs font-bold text-indigo-800 dark:text-indigo-200">
            {selectedLeadIds.length} selected
          </span>
          <button
            onClick={() => setShowSelectionAnalysis((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            title="Show cards & status breakdown of only the selected leads"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            {showSelectionAnalysis ? 'Hide analysis' : 'Analyze selection'}
          </button>
          <button
            onClick={handleBulkDelete}
            disabled={bulkDeleting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-50"
            title="Move all selected leads to Deleted Leads"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {bulkDeleting ? 'Deleting…' : 'Delete selected'}
          </button>
          <button
            onClick={clearSelection}
            className="ml-auto text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            Clear
          </button>
        </div>
      )}

      {/* Analysis of ONLY the selected leads. */}
      {isAdmin && subTab === 'leads' && showSelectionAnalysis && selectedLeadIds.length > 0 && (
        <SelectionAnalysisPanel leads={selectedLeads} statuses={statuses} />
      )}

      {/* Main View: Kanban or Table */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-16 text-center">
          <Building className="mx-auto h-8 w-8 text-slate-300" />
          <h3 className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">No leads match criteria</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {searchQuery || regionFilter !== 'all' || statusFilter !== 'all' || priorityFilter !== 'all'
              ? 'Try adjusting your filters or search terms.'
              : 'Inbound submissions will automatically route and populate here.'}
          </p>
        </div>
      ) : viewMode === 'kanban' ? (
        /* ================= KANBAN VIEW ================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-start">
          {statuses.map((status) => {
            const columnLeads = filteredLeads.filter((l) => l.status === status);
            const columnVal = columnLeads.reduce((acc, cur) => acc + (cur.estimated_value || 15000), 0);

            return (
              <div
                key={status}
                className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-3 shadow-2xs min-h-[500px]"
              >
                {/* Column Header with Count & Sum */}
                <div className="pb-2.5 border-b border-slate-200/80 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      {status}
                    </span>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-600 dark:text-slate-300 shadow-2xs border border-slate-200 dark:border-slate-700">
                      {columnLeads.length}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    ${columnVal.toLocaleString()}
                  </div>
                </div>

                {/* Cards Container */}
                <div className="space-y-2.5 flex-1">
                  {columnLeads.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-400 dark:text-slate-500">
                      Empty stage
                    </div>
                  ) : (
                    columnLeads.map((lead) => {
                      const daysAgo = Math.floor(
                        (Date.now() - new Date(lead.created_at).getTime()) / (1000 * 60 * 60 * 24)
                      );
                      const priority = lead.priority || 'Medium';

                      return (
                        <div
                          key={lead.id}
                          className="group rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-sm transition-all"
                        >
                          <div
                            onClick={() => onNavigate('lead-detail', lead.id)}
                            className="cursor-pointer"
                          >
                            <div className="flex items-start justify-between gap-1">
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                                {lead.name}
                              </h4>
                              <div className="flex items-center gap-1 shrink-0">
                                {isAdmin && (
                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleToggleFinal(lead.id, lead.name, !lead.is_final); }}
                                    disabled={finalTogglingId === lead.id}
                                    className={`transition-colors p-0.5 rounded disabled:opacity-50 border ${
                                      lead.is_final
                                        ? 'text-amber-500 hover:text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-500/10'
                                        : 'text-amber-500 hover:text-amber-600 border-amber-200 bg-white dark:bg-slate-800 hover:bg-amber-50'
                                    }`}
                                    title={lead.is_final ? 'Remove from Final Leads (stays in All Leads)' : 'Choose to work on — add to Final Leads'}
                                  >
                                    <Star className={`h-3.5 w-3.5 ${lead.is_final ? 'fill-amber-400 text-amber-500' : ''}`} />
                                  </button>
                                )}
                                {priority === 'High' ? (
                                <span className="inline-flex items-center gap-0.5 rounded bg-rose-50 dark:bg-rose-500/10 px-1 py-0.5 text-[9px] font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                                  <Flame className="h-2.5 w-2.5 text-rose-500 dark:text-rose-400" />
                                  High
                                </span>
                              ) : (
                                <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                                  {lead.region}
                                </span>
                              )}
                              </div>
                            </div>

                            {lead.company && (
                              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                                <Building className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
                                {lead.company}
                              </p>
                            )}

                            <div className="mt-2 flex items-center justify-between">
                              <span className="rounded bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                ${(lead.estimated_value || 15000).toLocaleString()}
                              </span>

                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                                {(lead.notes_count || 0) > 0 && (
                                  <span className="flex items-center gap-0.5 text-slate-500 dark:text-slate-400 font-medium">
                                    <MessageSquare className="h-2.5 w-2.5" />
                                    {lead.notes_count}
                                  </span>
                                )}
                                {(lead.emails_count || 0) > 0 && (
                                  <span className="flex items-center gap-0.5 text-blue-500 dark:text-blue-400 font-medium">
                                    <Mail className="h-2.5 w-2.5" />
                                    {lead.emails_count}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-50">
                              <span>
                                {daysAgo === 0 ? 'Today' : `${daysAgo}d ago`}
                              </span>
                              {isAdmin && (
                                <span
                                  className={`font-medium truncate max-w-[90px] ${
                                    lead.assigned_to_name
                                      ? 'text-slate-600'
                                      : 'text-amber-600 font-semibold'
                                  }`}
                                >
                                  {lead.assigned_to_name || 'Unassigned'}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Work On + Quick Stage Mover */}
                          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between gap-2">
                            {isAdmin && (
                              <button
                                onClick={(e) => { e.stopPropagation(); handleToggleFinal(lead.id, lead.name, !lead.is_final); }}
                                disabled={finalTogglingId === lead.id}
                                className={`transition-colors px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 border disabled:opacity-50 ${
                                  lead.is_final
                                    ? 'text-amber-700 bg-amber-50 border-amber-300 hover:bg-amber-100 dark:bg-amber-500/10 dark:border-amber-500/40 dark:text-amber-300'
                                    : 'text-amber-700 bg-white border-amber-300 hover:bg-amber-50 dark:bg-slate-800 dark:border-amber-500/40 dark:text-amber-300'
                                }`}
                                title={lead.is_final ? 'Remove from Final Leads (stays in All Leads)' : 'Choose to work on — add to Final Leads'}
                              >
                                <Star className={`h-3 w-3 ${lead.is_final ? 'fill-amber-400 text-amber-500' : ''}`} />
                                {finalTogglingId === lead.id ? 'Saving…' : lead.is_final ? 'In Final ✓' : 'Work On'}
                              </button>
                            )}
                            <div className="flex items-center gap-1.5 ml-auto">
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">Move:</span>
                              <select
                                value={lead.status}
                                onChange={(e) =>
                                  handleStatusChange(lead.id, e.target.value as LeadStatus)
                                }
                                className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 py-0.5 px-1.5 text-[10px] text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-hidden"
                              >
                                {statuses.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ================= TABLE VIEW ================= */
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300" id="leads-data-table">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  {isAdmin && (
                    <th className="py-3 px-3 w-10">
                      <input
                        type="checkbox"
                        checked={
                          filteredLeads.length > 0 &&
                          filteredLeads.every((l) => selectedLeadIds.includes(l.id))
                        }
                        onChange={toggleSelectAllLeads}
                        className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        title="Select / deselect all visible leads"
                      />
                    </th>
                  )}
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Est. Value</th>
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4">Pipeline Stage</th>
                  <th className="py-3 px-4">Website Types</th>
                  {isAdmin && <th className="py-3 px-4">Assignee</th>}
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    className={`transition-colors ${
                      selectedLeadIds.includes(lead.id)
                        ? 'bg-indigo-50/60 dark:bg-indigo-500/10'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    {isAdmin && (
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedLeadIds.includes(lead.id)}
                          onChange={() => toggleSelectLead(lead.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          title={`Select ${lead.name}`}
                        />
                      </td>
                    )}
                    {/* Contact */}
                    <td className="py-3 px-4">
                      <div
                        onClick={() => onNavigate('lead-detail', lead.id)}
                        className="cursor-pointer font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {lead.name}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-2">
                        <span>{lead.email}</span>
                        {lead.phone && <span className="font-mono">{lead.phone}</span>}
                      </div>
                    </td>

                    {/* Company */}
                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {lead.company || '—'}
                      </span>
                    </td>

                    {/* Priority */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          lead.priority === 'High'
                            ? 'bg-rose-50 text-rose-700 dark:text-rose-300 border border-rose-200'
                            : lead.priority === 'Low'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-50 text-amber-700 dark:text-amber-300 border border-amber-200'
                        }`}
                      >
                        {lead.priority === 'High' ? '🔥 High' : lead.priority || 'Medium'}
                      </span>
                    </td>

                    {/* Deal Value */}
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        ${(lead.estimated_value || 15000).toLocaleString()}
                      </span>
                    </td>

                    {/* Region */}
                    <td className="py-3 px-4">
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        {lead.region}
                      </span>
                    </td>

                    {/* Pipeline Stage */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          lead.status === 'New'
                            ? 'bg-blue-50 text-blue-700 dark:text-blue-300 border border-blue-200'
                            : lead.status === 'Contacted'
                            ? 'bg-amber-50 text-amber-700 dark:text-amber-300 border border-amber-200'
                            : lead.status === 'Demo Scheduled'
                            ? 'bg-purple-50 text-purple-700 dark:text-purple-300 border border-purple-200'
                            : lead.status === 'Negotiation'
                            ? 'bg-indigo-50 text-indigo-700 dark:text-indigo-300 border border-indigo-200'
                            : lead.status === 'Closed Won'
                            ? 'bg-emerald-50 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>

                    {/* Website Types (client-selected, drives employee routing) */}
                    <td className="py-3 px-4">
                      {lead.website_requirements ? (
                        <div className="flex flex-wrap items-center gap-1 max-w-[220px]">
                          {lead.website_requirements.split(', ').map((label) => (
                            <span
                              key={label}
                              className="inline-flex items-center rounded-md border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300"
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">Region rule</span>
                      )}
                    </td>

                    {/* Assignee */}
                    {isAdmin && (
                      <td className="py-3 px-4">
                        <span className={`text-xs ${lead.assigned_to_name ? 'text-slate-700 font-medium' : 'text-amber-600 font-semibold'}`}>
                          {lead.assigned_to_name || 'Unassigned'}
                        </span>
                      </td>
                    )}

                    {/* Activity */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1" title="Notes logged">
                          <MessageSquare className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                          {lead.notes_count || 0}
                        </span>
                        <span className="flex items-center gap-1" title="Automated emails sent">
                          <Mail className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                          {lead.emails_count || 0}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {isAdmin && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleToggleFinal(lead.id, lead.name, !lead.is_final); }}
                            disabled={finalTogglingId === lead.id}
                            className={`transition-colors px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border disabled:opacity-50 ${
                              lead.is_final
                                ? 'text-amber-700 bg-amber-50 border-amber-300 hover:bg-amber-100'
                                : 'text-amber-700 bg-white border-amber-300 hover:bg-amber-50'
                            }`}
                            title={lead.is_final ? 'Remove from Final Leads (stays in All Leads)' : 'Choose to work on — add to Final Leads'}
                          >
                            <Star className={`h-3.5 w-3.5 ${lead.is_final ? 'fill-amber-400 text-amber-500' : ''}`} />
                            {finalTogglingId === lead.id ? 'Saving…' : lead.is_final ? 'In Final ✓' : 'Work On'}
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteLead(lead.id, lead.name); }}
                            className="text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-500/10"
                            title="Delete lead"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); onNavigate('lead-detail', lead.id); }}
                          className="text-xs font-medium text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-800 transition-colors inline-flex items-center gap-1"
                          title={`Open ${lead.name}'s full profile`}
                        >
                          <span>View</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};

/**
 * Cards + status breakdown for ONLY the leads the admin selected. Answers
 * "what's in this batch?" without navigating away. Pure client-side math over
 * the already-loaded selection — no extra requests.
 */
const SelectionAnalysisPanel: React.FC<{ leads: Lead[]; statuses: LeadStatus[] }> = ({
  leads,
  statuses,
}) => {
  const total = leads.length;
  const totalValue = leads.reduce(
    (acc, l) => acc + (l.status !== 'Closed Lost' ? l.estimated_value || 15000 : 0),
    0
  );
  const won = leads.filter((l) => l.status === 'Closed Won').length;
  const highPriority = leads.filter((l) => l.priority === 'High').length;
  const assigned = leads.filter((l) => l.assigned_to != null).length;
  const byStatus = statuses
    .map((status) => ({
      status,
      count: leads.filter((l) => l.status === status).length,
    }))
    .filter((row) => row.count > 0);
  const maxStatus = Math.max(1, ...byStatus.map((r) => r.count));

  return (
    <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Selection analysis · {total} lead{total === 1 ? '' : 's'}
        </h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        <MiniStat label="Selected" value={total} sub="leads in view" />
        <MiniStat label="Pipeline value" value={`$${totalValue.toLocaleString()}`} sub="open deals" tone="emerald" />
        <MiniStat label="Closed won" value={won} sub="converted" tone="emerald" />
        <MiniStat label="High priority" value={highPriority} sub="urgent" tone="rose" />
        <MiniStat label="Assigned" value={`${assigned}/${total}`} sub="have an owner" />
      </div>

      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Status breakdown
        </p>
        <div className="space-y-2">
          {byStatus.length > 0 ? (
            byStatus.map((row) => (
              <div key={row.status} className="flex items-center gap-2">
                <span className="w-24 shrink-0 truncate text-[11px] text-slate-600 dark:text-slate-300">
                  {row.status}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${(row.count / maxStatus) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-right text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {row.count}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 dark:text-slate-500">No leads selected.</p>
          )}
        </div>
      </div>
    </div>
  );
};

const MiniStat: React.FC<{
  label: string;
  value: string | number;
  sub?: string;
  tone?: 'emerald' | 'rose';
}> = ({ label, value, sub, tone }) => (
  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 p-3">
    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
    <div
      className={`mt-1 text-xl font-bold ${
        tone === 'emerald'
          ? 'text-emerald-700 dark:text-emerald-300'
          : tone === 'rose'
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-slate-900 dark:text-white'
      }`}
    >
      {value}
    </div>
    {sub && <span className="text-[10px] text-slate-400 dark:text-slate-500">{sub}</span>}
  </div>
);

/** One of the three Leads-menu chips. */
const LeadChip: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: string;
}> = ({ active, onClick, icon, label, badge }) => (
  <button
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
      active
        ? 'bg-indigo-600 text-white shadow-xs'
        : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:text-indigo-700'
    }`}
  >
    {icon}
    {label}
    {badge && (
      <span
        className={`rounded px-1 py-0.5 text-[9px] font-bold uppercase ${
          active ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
        }`}
      >
        {badge}
      </span>
    )}
  </button>
);
