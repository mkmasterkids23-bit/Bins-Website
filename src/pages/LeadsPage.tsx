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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Lead, LeadStatus, LeadRegion, User as UserType } from '../types';

interface LeadsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
  initialEmployeeFilter?: string;
  showAgentLeadsMenu?: boolean;
  onToggleAgentLeadsMenu?: (show: boolean) => Promise<void>;
}

export const LeadsPage: React.FC<LeadsPageProps> = ({
  onNavigate,
  initialEmployeeFilter = 'all',
  showAgentLeadsMenu = false,
  onToggleAgentLeadsMenu,
}) => {
  const { user, authFetch } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [leads, setLeads] = useState<Lead[]>([]);
  const [employees, setEmployees] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('table');
  const [sheetsPendingCount, setSheetsPendingCount] = useState<number>(0);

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
    fetchLeads();
  }, [statusFilter, employeeFilter, regionFilter]);

  useEffect(() => {
    fetchEmployees();
  }, [isAdmin]);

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
        showToast(`"${leadName}" moved to Deleted Leads`);
      }
    } catch (err) {
      console.error('Failed to delete lead:', err);
    }
  };

  const exportCSV = () => {
    if (leads.length === 0) return;
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Company', 'Region', 'Stage', 'Priority', 'Estimated Value', 'Assignee', 'Created At'];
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

  return (
    <div className="space-y-5">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {isAdmin ? 'All Inbound Leads & Pipeline' : 'My Territory Pipeline'}
            </h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {filteredLeads.length} Leads
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {isAdmin
              ? 'Real-time sales lifecycle tracking, territory distribution, and deal valuations.'
              : 'Assigned directly to you via automated territory routing rules.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Admin Agent Leads Workflow Button */}
          {isAdmin && (
            !showAgentLeadsMenu ? (
              <button
                onClick={async () => {
                  if (onToggleAgentLeadsMenu) {
                    await onToggleAgentLeadsMenu(true);
                  }
                  showToast('Agent Leads menu added to sidebar. Connected to Google Sheet: Leads (sheet 1).');
                  onNavigate('agent-leads');
                }}
                id="leads-add-agent-leads-btn"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 hover:border-emerald-400 transition-all shadow-2xs"
                title="Connect and add Agent Leads from Google Sheet Leads (sheet 1) to sidebar"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                <span>Add Agent Leads to Work On</span>
                {sheetsPendingCount > 0 && (
                  <span className="rounded-full bg-emerald-600 text-white px-1.5 py-0.2 text-[10px] font-bold">
                    {sheetsPendingCount}
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={() => onNavigate('agent-leads')}
                id="leads-work-on-agent-leads-btn"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs"
                title="Work on Agent Leads from Google Sheet Leads (sheet 1)"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-white" />
                <span>Work on Agent Leads</span>
                {sheetsPendingCount > 0 && (
                  <span className="rounded-full bg-emerald-800 text-emerald-100 px-1.5 py-0.2 text-[10px] font-bold">
                    {sheetsPendingCount}
                  </span>
                )}
              </button>
            )
          )}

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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
            title="Download CSV spreadsheet"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          {/* View mode toggle (Kanban vs Table) */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-1 shadow-2xs">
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

      {/* Admin Notice Banner when Agent Leads menu is not yet added */}
      {isAdmin && !showAgentLeadsMenu && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-950 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-2xs">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-slate-900">
                  Google Sheet: <strong>"Leads"</strong> • Worksheet: <strong>"sheet 1"</strong>
                </p>
                <span className="rounded-full bg-emerald-200/70 px-2 py-0.2 text-[10px] font-bold text-emerald-800">
                  Ready to Sync
                </span>
              </div>
              <p className="text-slate-600 text-[11px] mt-0.5">
                {sheetsPendingCount > 0
                  ? `${sheetsPendingCount} agent-submitted prospect(s) awaiting review. Add the Agent Leads menu to your workspace to evaluate and work on them.`
                  : 'Connect your agent lead pipeline directly from Google Sheet "Leads", worksheet "sheet 1".'}
              </p>
            </div>
          </div>
          <button
            onClick={async () => {
              if (onToggleAgentLeadsMenu) {
                await onToggleAgentLeadsMenu(true);
              }
              showToast('Agent Leads menu added to sidebar. Connected to Google Sheet: Leads (sheet 1).');
              onNavigate('agent-leads');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors shrink-0 shadow-2xs"
          >
            <span>Add Agent Leads to Work On</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Pipeline Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500">Filtered Leads</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900">{filteredLeads.length}</span>
            <span className="text-[10px] text-slate-400">records</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500">Pipeline Deal Value</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-emerald-700">
              ${totalFilteredValue.toLocaleString()}
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500">High Priority</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-rose-600">{highPriorityTotal}</span>
            <span className="text-[10px] text-rose-500">urgent accounts</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500">Avg Lead Value</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900">
              ${filteredLeads.length > 0 ? Math.round(totalFilteredValue / filteredLeads.length).toLocaleString() : '0'}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
        {/* Search input */}
        <div className="relative min-w-[200px] flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="h-3.5 w-3.5" />
          </div>
          <input
            type="text"
            id="leads-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or company..."
            className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-hidden focus:ring-1 focus:ring-indigo-100"
          />
        </div>

        {/* Priority Filter */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="font-medium">Priority:</span>
          <select
            id="leads-priority-filter"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white py-1 px-2 text-xs text-slate-800 focus:border-indigo-600 focus:outline-hidden"
          >
            <option value="all">All Priorities</option>
            <option value="High">🔥 High Priority</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* Region Filter */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="font-medium">Region:</span>
          <select
            id="leads-region-filter"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white py-1 px-2 text-xs text-slate-800 focus:border-indigo-600 focus:outline-hidden"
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
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="font-medium">Stage:</span>
          <select
            id="leads-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white py-1 px-2 text-xs text-slate-800 focus:border-indigo-600 focus:outline-hidden"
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
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="font-medium">Representative:</span>
            <select
              id="leads-employee-filter"
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white py-1 px-2 text-xs text-slate-800 focus:border-indigo-600 focus:outline-hidden"
            >
              <option value="all">All Team Members</option>
              <option value="unassigned">⚠️ Unassigned Only</option>
              {employees
                .filter((emp) => emp.role === 'employee')
                .map((emp) => (
                  <option key={emp.id} value={String(emp.id)}>
                    {emp.name} ({emp.email})
                  </option>
                ))}
            </select>
          </div>
        )}
      </div>

      {/* Main View: Kanban or Table */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Building className="mx-auto h-8 w-8 text-slate-300" />
          <h3 className="mt-2 text-sm font-semibold text-slate-800">No leads match criteria</h3>
          <p className="text-xs text-slate-500">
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
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/80 p-3 shadow-2xs min-h-[500px]"
              >
                {/* Column Header with Count & Sum */}
                <div className="pb-2.5 border-b border-slate-200/80 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {status}
                    </span>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold text-slate-600 shadow-2xs border border-slate-200">
                      {columnLeads.length}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                    ${columnVal.toLocaleString()}
                  </div>
                </div>

                {/* Cards Container */}
                <div className="space-y-2.5 flex-1">
                  {columnLeads.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-400">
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
                          className="group rounded-lg border border-slate-200 bg-white p-3 shadow-xs hover:border-indigo-300 hover:shadow-sm transition-all"
                        >
                          <div
                            onClick={() => onNavigate('lead-detail', lead.id)}
                            className="cursor-pointer"
                          >
                            <div className="flex items-start justify-between gap-1">
                              <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                                {lead.name}
                              </h4>
                              {priority === 'High' ? (
                                <span className="inline-flex items-center gap-0.5 rounded bg-rose-50 px-1 py-0.5 text-[9px] font-bold text-rose-700 border border-rose-200">
                                  <Flame className="h-2.5 w-2.5 text-rose-500" />
                                  High
                                </span>
                              ) : (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {lead.region}
                                </span>
                              )}
                            </div>

                            {lead.company && (
                              <p className="mt-1 text-[11px] text-slate-500 truncate flex items-center gap-1">
                                <Building className="h-3 w-3 shrink-0 text-slate-400" />
                                {lead.company}
                              </p>
                            )}

                            <div className="mt-2 flex items-center justify-between">
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                ${(lead.estimated_value || 15000).toLocaleString()}
                              </span>

                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                {(lead.notes_count || 0) > 0 && (
                                  <span className="flex items-center gap-0.5 text-slate-500 font-medium">
                                    <MessageSquare className="h-2.5 w-2.5" />
                                    {lead.notes_count}
                                  </span>
                                )}
                                {(lead.emails_count || 0) > 0 && (
                                  <span className="flex items-center gap-0.5 text-blue-500 font-medium">
                                    <Mail className="h-2.5 w-2.5" />
                                    {lead.emails_count}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-50">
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

                          {/* Quick Stage Mover */}
                          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-[10px] text-slate-400">Move:</span>
                            <select
                              value={lead.status}
                              onChange={(e) =>
                                handleStatusChange(lead.id, e.target.value as LeadStatus)
                              }
                              className="rounded border border-slate-200 bg-slate-50 py-0.5 px-1.5 text-[10px] text-slate-700 focus:border-indigo-500 focus:outline-hidden"
                            >
                              {statuses.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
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
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600" id="leads-data-table">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Est. Value</th>
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4">Pipeline Stage</th>
                  {isAdmin && <th className="py-3 px-4">Assignee</th>}
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Contact */}
                    <td className="py-3 px-4">
                      <div
                        onClick={() => onNavigate('lead-detail', lead.id)}
                        className="cursor-pointer font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {lead.name}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2">
                        <span>{lead.email}</span>
                        {lead.phone && <span className="font-mono">{lead.phone}</span>}
                      </div>
                    </td>

                    {/* Company */}
                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-700">
                        {lead.company || '—'}
                      </span>
                    </td>

                    {/* Priority */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          lead.priority === 'High'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : lead.priority === 'Low'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {lead.priority === 'High' ? '🔥 High' : lead.priority || 'Medium'}
                      </span>
                    </td>

                    {/* Deal Value */}
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900">
                        ${(lead.estimated_value || 15000).toLocaleString()}
                      </span>
                    </td>

                    {/* Region */}
                    <td className="py-3 px-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {lead.region}
                      </span>
                    </td>

                    {/* Pipeline Stage */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          lead.status === 'New'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : lead.status === 'Contacted'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : lead.status === 'Demo Scheduled'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : lead.status === 'Negotiation'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : lead.status === 'Closed Won'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {lead.status}
                      </span>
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
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1" title="Notes logged">
                          <MessageSquare className="h-3 w-3 text-slate-400" />
                          {lead.notes_count || 0}
                        </span>
                        <span className="flex items-center gap-1" title="Automated emails sent">
                          <Mail className="h-3 w-3 text-slate-400" />
                          {lead.emails_count || 0}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {isAdmin && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteLead(lead.id, lead.name); }}
                            className="text-slate-400 hover:text-rose-600 transition-colors p-1 rounded hover:bg-rose-50"
                            title="Delete lead"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <span className="text-xs font-medium text-indigo-600 group-hover:text-indigo-800 transition-colors inline-flex items-center gap-1">
                          <span>View</span>
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
