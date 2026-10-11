import React, { useState, useEffect, useMemo } from 'react';
import {
  Database,
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Plus,
  RefreshCw,
  Eye,
  Edit,
  Mail,
  ExternalLink,
  ChevronDown,
  CheckSquare,
  Sparkles,
  Phone,
  Building,
  User,
  MapPin,
  Calendar,
  DollarSign,
  AlertTriangle,
  Copy,
  Check,
  X,
  FileSpreadsheet,
  FileCode,
  SlidersHorizontal,
  ChevronRight,
  Shield,
  Layers,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import { subscribeDataChanged, scopeMatches, broadcastDataChanged } from '../utils/liveSync';
import { Lead, LeadStatus, LeadRegion } from '../types';
import { AIDraftEmailModal } from '../components/AIDraftEmailModal';

interface ClientDatabasePageProps {
  onNavigate: (view: string, leadId?: number) => void;
}

type DensityMode = 'compact' | 'comfortable' | 'spacious';

interface ColumnDef {
  id: string;
  label: string;
  sqlType: string;
  defaultVisible: boolean;
}

const ALL_COLUMNS: ColumnDef[] = [
  { id: 'id', label: 'Record ID', sqlType: 'INT4 (PK)', defaultVisible: true },
  { id: 'name', label: 'Client Name', sqlType: 'VARCHAR(255)', defaultVisible: true },
  { id: 'company', label: 'Company / Account', sqlType: 'VARCHAR(255)', defaultVisible: true },
  { id: 'email', label: 'Email Address', sqlType: 'VARCHAR(255)', defaultVisible: true },
  { id: 'phone', label: 'Phone Number', sqlType: 'VARCHAR(64)', defaultVisible: true },
  { id: 'status', label: 'Stage / Status', sqlType: 'ENUM(STAGE)', defaultVisible: true },
  { id: 'priority', label: 'Priority', sqlType: 'ENUM(PRIORITY)', defaultVisible: true },
  { id: 'estimated_value', label: 'Deal Value ($)', sqlType: 'NUMERIC(12,2)', defaultVisible: true },
  { id: 'probability', label: 'Win Prob (%)', sqlType: 'INT2', defaultVisible: true },
  { id: 'expected_close_date', label: 'Close Date', sqlType: 'DATE', defaultVisible: true },
  { id: 'region', label: 'Region / Territory', sqlType: 'VARCHAR(64)', defaultVisible: true },
  { id: 'source', label: 'Inbound Source', sqlType: 'VARCHAR(64)', defaultVisible: false },
  { id: 'assigned_to_name', label: 'Assigned Rep', sqlType: 'FK(USERS)', defaultVisible: true },
  { id: 'risk_level', label: 'AI Health / Risk', sqlType: 'ENUM(RISK)', defaultVisible: true },
  { id: 'activity_metrics', label: 'Activity Logs', sqlType: 'COMPUTED', defaultVisible: true },
  { id: 'message', label: 'Client Inquiry', sqlType: 'TEXT', defaultVisible: true },
  { id: 'created_at', label: 'Ingest Date', sqlType: 'TIMESTAMPTZ', defaultVisible: true },
  { id: 'actions', label: 'Actions', sqlType: 'OPERATIONS', defaultVisible: true },
];

export const ClientDatabasePage: React.FC<ClientDatabasePageProps> = ({ onNavigate }) => {
  const { user, authFetch } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Data state
  const [leads, setLeads] = useState<Lead[]>([]);
  // Live staff directory: assignment dropdowns + rep filter always mirror the
  // DB — new hires appear, deleted staff vanish — via the `staff` broadcast.
  const { staff: employees } = useStaffDirectory();
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Query Controls
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [repFilter, setRepFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');

  // Sorting
  const [sortField, setSortField] = useState<keyof Lead | 'activity_metrics'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Display configurations
  const [density, setDensity] = useState<DensityMode>('comfortable');
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    ALL_COLUMNS.forEach((col) => {
      initial[col.id] = col.defaultVisible;
    });
    return initial;
  });
  const [showColumnPicker, setShowColumnPicker] = useState(false);

  // Selection
  const [selectedRowIds, setSelectedRowIds] = useState<number[]>([]);

  // Inspect Drawer
  const [inspectLead, setInspectLead] = useState<Lead | null>(null);

  // Quick Edit Modal
  const [editLead, setEditLead] = useState<Lead | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  // Insert Record Modal
  const [showInsertModal, setShowInsertModal] = useState(false);
  const [insertSaving, setInsertSaving] = useState(false);
  const [newClientForm, setNewClientForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    region: 'West' as LeadRegion,
    priority: 'Medium' as 'High' | 'Medium' | 'Low',
    status: 'New' as LeadStatus,
    estimated_value: 20000,
    probability: 40,
    expected_close_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    assigned_to: user?.role === 'employee' ? String(user.id) : '',
    message: '',
  });

  // AI Email Copilot
  const [emailModalLead, setEmailModalLead] = useState<Lead | null>(null);

  // Bulk Operations State
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [showBulkTaskModal, setShowBulkTaskModal] = useState(false);
  const [bulkTaskTitle, setBulkTaskTitle] = useState('');
  const [bulkTaskDueDate, setBulkTaskDueDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Copy helper
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Fetch initial data
  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const leadsRes = await authFetch('/api/leads');

      if (leadsRes.ok) {
        const data = await leadsRes.json();
        setLeads(data.leads || []);
      }

    } catch (err) {
      console.error('Failed to load database records:', err);
      showToast('Error querying client database.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) fetchData();
      }),
    [authFetch]
  );

  useEffect(() => {
    if (
      repFilter !== 'all' &&
      repFilter !== 'unassigned' &&
      !employees.some((employee) => String(employee.id) === repFilter)
    ) {
      setRepFilter('all');
    }
  }, [employees, repFilter]);

  // Filtered & Sorted Records
  const processedLeads = useMemo(() => {
    let result = [...leads];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (lead) =>
          lead.name.toLowerCase().includes(q) ||
          lead.email.toLowerCase().includes(q) ||
          (lead.phone && lead.phone.toLowerCase().includes(q)) ||
          (lead.company && lead.company.toLowerCase().includes(q)) ||
          (lead.company_name_full && lead.company_name_full.toLowerCase().includes(q)) ||
          (lead.region && lead.region.toLowerCase().includes(q)) ||
          (lead.message && lead.message.toLowerCase().includes(q)) ||
          (lead.assigned_to_name && lead.assigned_to_name.toLowerCase().includes(q)) ||
          (lead.source && lead.source.toLowerCase().includes(q))
      );
    }

    // Stage filter
    if (stageFilter !== 'all') {
      result = result.filter((l) => l.status === stageFilter);
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      result = result.filter((l) => l.priority === priorityFilter);
    }

    // Region filter
    if (regionFilter !== 'all') {
      result = result.filter((l) => l.region === regionFilter);
    }

    // Rep filter
    if (repFilter !== 'all') {
      if (repFilter === 'unassigned') {
        result = result.filter((l) => !l.assigned_to);
      } else {
        result = result.filter((l) => String(l.assigned_to) === repFilter);
      }
    }

    // Risk filter
    if (riskFilter !== 'all') {
      result = result.filter((l) => l.risk_level === riskFilter);
    }

    // Sorting
    result.sort((a, b) => {
      let valA: any = a[sortField as keyof Lead];
      let valB: any = b[sortField as keyof Lead];

      if (sortField === 'activity_metrics') {
        valA = (a.notes_count || 0) + (a.emails_count || 0) + (a.tasks_count || 0);
        valB = (b.notes_count || 0) + (b.emails_count || 0) + (b.tasks_count || 0);
      }

      if (valA === undefined || valA === null) valA = '';
      if (valB === undefined || valB === null) valB = '';

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      if (strA < strB) return sortOrder === 'asc' ? -1 : 1;
      if (strA > strB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [
    leads,
    searchQuery,
    stageFilter,
    priorityFilter,
    regionFilter,
    repFilter,
    riskFilter,
    sortField,
    sortOrder,
  ]);

  // Aggregate statistics
  const totalGrossValue = useMemo(() => {
    return processedLeads.reduce((acc, l) => acc + (l.estimated_value || 0), 0);
  }, [processedLeads]);

  const totalWeightedValue = useMemo(() => {
    return processedLeads.reduce((acc, l) => {
      const prob = l.probability !== undefined ? l.probability : 50;
      return acc + (l.estimated_value || 0) * (prob / 100);
    }, 0);
  }, [processedLeads]);

  const avgWinProbability = useMemo(() => {
    if (processedLeads.length === 0) return 0;
    const sum = processedLeads.reduce((acc, l) => acc + (l.probability || 50), 0);
    return Math.round(sum / processedLeads.length);
  }, [processedLeads]);

  // Toggle sorting
  const handleSort = (field: keyof Lead | 'activity_metrics') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Row selection
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedRowIds(processedLeads.map((l) => l.id));
    } else {
      setSelectedRowIds([]);
    }
  };

  const handleSelectRow = (id: number) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id]
    );
  };

  // Bulk Operations Dispatcher
  const executeBulkUpdate = async (params: {
    assigned_to?: number | null;
    status?: string;
    priority?: string;
    add_task?: { title: string; due_date?: string; priority?: string };
  }) => {
    if (selectedRowIds.length === 0) return;
    try {
      setIsBulkUpdating(true);
      const res = await authFetch('/api/leads/bulk-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_ids: selectedRowIds,
          ...params,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        showToast(`Bulk updated ${data.updated_count} client record(s) successfully!`);
        setSelectedRowIds([]);
        setShowBulkTaskModal(false);
        fetchData();
        if (params.assigned_to !== undefined) broadcastDataChanged('leads');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to apply bulk update');
      }
    } catch (err) {
      console.error('Bulk update error:', err);
      showToast('Error executing bulk operation');
    } finally {
      setIsBulkUpdating(false);
    }
  };

  // Export CSV
  const exportToCSV = () => {
    const exportData = selectedRowIds.length > 0
      ? leads.filter((l) => selectedRowIds.includes(l.id))
      : processedLeads;

    const headers = [
      'Record ID',
      'Client Name',
      'Company',
      'Email',
      'Phone',
      'Stage',
      'Priority',
      'Deal Value ($)',
      'Probability (%)',
      'Expected Close Date',
      'Region',
      'Source',
      'Assigned Rep',
      'Risk Level',
      'AI Score',
      'Notes Count',
      'Emails Count',
      'Tasks Count',
      'Client Message',
      'Created At',
      'Updated At',
    ];

    const rows = exportData.map((l) => [
      `CLI-${String(l.id).padStart(3, '0')}`,
      `"${(l.name || '').replace(/"/g, '""')}"`,
      `"${(l.company || l.company_name_full || '').replace(/"/g, '""')}"`,
      `"${(l.email || '').replace(/"/g, '""')}"`,
      `"${(l.phone || '').replace(/"/g, '""')}"`,
      l.status,
      l.priority || 'Medium',
      l.estimated_value || 0,
      l.probability || 50,
      l.expected_close_date || '',
      l.region,
      l.source,
      `"${(l.assigned_to_name || 'Unassigned').replace(/"/g, '""')}"`,
      l.risk_level || 'Low',
      l.ai_score || 75,
      l.notes_count || 0,
      l.emails_count || 0,
      l.tasks_count || 0,
      `"${(l.message || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      l.created_at,
      l.updated_at,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `client_database_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${exportData.length} client database rows as CSV`);
  };

  // Export JSON
  const exportToJSON = () => {
    const exportData = selectedRowIds.length > 0
      ? leads.filter((l) => selectedRowIds.includes(l.id))
      : processedLeads;

    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `client_database_dump_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast(`Exported ${exportData.length} raw client database objects as JSON`);
  };

  // Quick Status change inline
  const handleInlineStatusChange = async (leadId: number, newStatus: LeadStatus) => {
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
        showToast(`Record #CLI-${String(leadId).padStart(3, '0')} stage updated to "${newStatus}"`);
        broadcastDataChanged('leads');
      } else {
        showToast('Failed to update stage.');
      }
    } catch (err) {
      showToast('Error updating database row.');
    }
  };

  // Quick Insert Client
  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientForm.name.trim() || !newClientForm.email.trim() || !newClientForm.phone.trim()) {
      showToast('Name, Email, and Phone are required.');
      return;
    }

    setInsertSaving(true);
    try {
      const res = await authFetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newClientForm,
          assigned_to: newClientForm.assigned_to ? Number(newClientForm.assigned_to) : null,
        }),
      });

      if (res.ok) {
        showToast('New client record inserted into database successfully.');
        setShowInsertModal(false);
        setNewClientForm({
          name: '',
          email: '',
          phone: '',
          company: '',
          region: 'West',
          priority: 'Medium',
          status: 'New',
          estimated_value: 20000,
          probability: 40,
          expected_close_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          assigned_to: user?.role === 'employee' ? String(user.id) : '',
          message: '',
        });
        fetchData();
        broadcastDataChanged('leads');
      } else {
        const err = await res.json();
        showToast('Failed to insert record: ' + (err.error || 'Server error'));
      }
    } catch (err) {
      showToast('Error communicating with database.');
    } finally {
      setInsertSaving(false);
    }
  };

  // Quick Edit Client Save
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLead) return;

    setEditSaving(true);
    try {
      const res = await authFetch(`/api/leads/${editLead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editLead.name,
          email: editLead.email,
          phone: editLead.phone,
          company: editLead.company,
          region: editLead.region,
          status: editLead.status,
          priority: editLead.priority,
          estimated_value: editLead.estimated_value,
          probability: editLead.probability,
          expected_close_date: editLead.expected_close_date,
          assigned_to: editLead.assigned_to,
          message: editLead.message,
        }),
      });

      if (res.ok) {
        showToast(`Record #CLI-${String(editLead.id).padStart(3, '0')} updated successfully.`);
        setEditLead(null);
        fetchData();
        broadcastDataChanged('leads');
      } else {
        const err = await res.json();
        showToast('Error updating record: ' + (err.error || 'Check permissions'));
      }
    } catch (err) {
      showToast('Network error while updating record.');
    } finally {
      setEditSaving(false);
    }
  };

  // Helper status color classes
  const getStagePill = (status: LeadStatus) => {
    switch (status) {
      case 'New':
        return 'bg-blue-50 text-blue-700 dark:text-blue-300 border-blue-200';
      case 'Contacted':
        return 'bg-indigo-50 text-indigo-700 dark:text-indigo-300 border-indigo-200';
      case 'Demo Scheduled':
        return 'bg-amber-50 text-amber-700 dark:text-amber-300 border-amber-200';
      case 'Negotiation':
        return 'bg-purple-50 text-purple-700 dark:text-purple-300 border-purple-200';
      case 'Closed Won':
        return 'bg-emerald-50 text-emerald-700 dark:text-emerald-300 border-emerald-200';
      case 'Closed Lost':
        return 'bg-rose-50 text-rose-700 dark:text-rose-300 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 dark:text-slate-200 border-slate-200';
    }
  };

  const getPriorityBadge = (priority?: string) => {
    switch (priority) {
      case 'High':
        return 'bg-rose-50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30 font-semibold';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 dark:text-amber-300 border-amber-200';
      case 'Low':
        return 'bg-slate-100 text-slate-600 dark:text-slate-300 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-600 dark:text-slate-300 border-slate-200';
    }
  };

  const getRiskBadge = (risk?: string) => {
    switch (risk) {
      case 'High':
        return 'bg-rose-50 text-rose-700 dark:text-rose-300 border-rose-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 dark:text-amber-300 border-amber-200';
      case 'Low':
        return 'bg-emerald-50 text-emerald-700 dark:text-emerald-300 border-emerald-200';
      default:
        return 'bg-slate-50 text-slate-600 dark:text-slate-300 border-slate-200';
    }
  };

  // Density row padding
  const densityPadding =
    density === 'compact' ? 'py-1.5 px-3 text-xs' : density === 'comfortable' ? 'py-2.5 px-3.5 text-xs' : 'py-3.5 px-4 text-sm';

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner / Title Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs border border-slate-200 dark:border-slate-700">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Client Database & Master Registry
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live SQL Table
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Full-fidelity relational grid of all client accounts, commercial parameters, original inquiry payloads, and rep assignments.
              </p>
            </div>
          </div>
        </div>

        {/* Global Database Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={fetchData}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors shadow-2xs disabled:opacity-50"
            title="Refresh database query"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-slate-500 dark:text-slate-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={exportToCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors shadow-2xs"
            title="Export full client database to CSV file"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={exportToJSON}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors shadow-2xs"
            title="Export raw client documents as JSON"
          >
            <FileCode className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={() => setShowInsertModal(true)}
            id="btn-insert-client-record"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Insert Client Row</span>
          </button>
        </div>
      </div>

      {/* Aggregate KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Total Client Records</span>
            <Database className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              {processedLeads.length}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              of {leads.length} in db
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Gross Pipeline Value</span>
            <DollarSign className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
              ${totalGrossValue.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Weighted Forecast</span>
            <Layers className="h-3.5 w-3.5 text-purple-500 dark:text-purple-400" />
          </div>
          <div className="mt-1">
            <span className="text-xl font-bold font-mono text-purple-700 dark:text-purple-300">
              ${Math.round(totalWeightedValue).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
            <span>Average Win Probability</span>
            <Sparkles className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xl font-bold font-mono text-amber-700 dark:text-amber-300">
              {avgWinProbability}%
            </span>
            <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all"
                style={{ width: `${avgWinProbability}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Query Bar, Search, Filters & Table Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-xs space-y-3">
        {/* Row 1: Search and High-Level Views */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Universal Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search across all client details (name, email, phone, company, inquiry text, region, rep)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:bg-white focus:outline-hidden transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Density Controls & Column Selector */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Density Selector */}
            <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-0.5 text-xs text-slate-600 dark:text-slate-300">
              <button
                onClick={() => setDensity('compact')}
                className={`rounded px-2 py-1 font-medium transition-colors ${
                  density === 'compact' ? 'bg-white font-bold text-indigo-700 dark:text-indigo-300 shadow-2xs' : 'hover:text-slate-900'
                }`}
                title="Compact density for maximum visible client rows"
              >
                Compact
              </button>
              <button
                onClick={() => setDensity('comfortable')}
                className={`rounded px-2 py-1 font-medium transition-colors ${
                  density === 'comfortable' ? 'bg-white font-bold text-indigo-700 dark:text-indigo-300 shadow-2xs' : 'hover:text-slate-900'
                }`}
                title="Comfortable density"
              >
                Normal
              </button>
              <button
                onClick={() => setDensity('spacious')}
                className={`rounded px-2 py-1 font-medium transition-colors ${
                  density === 'spacious' ? 'bg-white font-bold text-indigo-700 dark:text-indigo-300 shadow-2xs' : 'hover:text-slate-900'
                }`}
                title="Spacious density"
              >
                Spacious
              </button>
            </div>

            {/* Column Visibility Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowColumnPicker(!showColumnPicker)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>Columns ({Object.values(visibleColumns).filter(Boolean).length})</span>
                <ChevronDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
              </button>

              {showColumnPicker && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-xl z-30 animate-in fade-in duration-100 max-h-80 overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-1.5 mb-1 px-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Toggle Fields
                    </span>
                    <button
                      onClick={() => {
                        const allOn: Record<string, boolean> = {};
                        ALL_COLUMNS.forEach((c) => (allOn[c.id] = true));
                        setVisibleColumns(allOn);
                      }}
                      className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                    >
                      Show All
                    </button>
                  </div>
                  <div className="space-y-0.5">
                    {ALL_COLUMNS.map((col) => (
                      <label
                        key={col.id}
                        className="flex items-center justify-between rounded-md px-2 py-1 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <span className="text-slate-700 dark:text-slate-200 font-medium">{col.label}</span>
                        <input
                          type="checkbox"
                          checked={!!visibleColumns[col.id]}
                          onChange={(e) =>
                            setVisibleColumns((prev) => ({
                              ...prev,
                              [col.id]: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 h-3.5 w-3.5"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: SQL Filter Predicates */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs flex-wrap">
          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 font-semibold text-[11px] uppercase tracking-wider shrink-0 pr-1">
            <Filter className="h-3 w-3" />
            <span>Filters:</span>
          </div>

          {/* Stage Filter */}
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-hidden"
          >
            <option value="all">Stage: All Stages</option>
            <option value="New">Stage: New</option>
            <option value="Contacted">Stage: Contacted</option>
            <option value="Demo Scheduled">Stage: Demo Scheduled</option>
            <option value="Negotiation">Stage: Negotiation</option>
            <option value="Closed Won">Stage: Closed Won</option>
            <option value="Closed Lost">Stage: Closed Lost</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-hidden"
          >
            <option value="all">Priority: All</option>
            <option value="High">Priority: High</option>
            <option value="Medium">Priority: Medium</option>
            <option value="Low">Priority: Low</option>
          </select>

          {/* Region Filter */}
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-hidden"
          >
            <option value="all">Region: All</option>
            <option value="West">Region: West</option>
            <option value="East">Region: East</option>
            <option value="North">Region: North</option>
            <option value="South">Region: South</option>
            <option value="Other">Region: Other</option>
          </select>

          {/* Assigned Rep Filter */}
          {isAdmin && (
            <select
              value={repFilter}
              onChange={(e) => setRepFilter(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-hidden"
            >
              <option value="all">Owner: All Reps</option>
              <option value="unassigned">Owner: Unassigned</option>
              {employees.map((emp) => (
                <option key={emp.id} value={String(emp.id)}>
                  Owner: {emp.name}
                </option>
              ))}
            </select>
          )}

          {/* Risk Level Filter */}
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-hidden"
          >
            <option value="all">Risk: All Risk</option>
            <option value="Low">Risk: Low</option>
            <option value="Medium">Risk: Medium</option>
            <option value="High">Risk: High</option>
          </select>

          {/* Clear Filters Reset Button */}
          {(stageFilter !== 'all' ||
            priorityFilter !== 'all' ||
            regionFilter !== 'all' ||
            repFilter !== 'all' ||
            riskFilter !== 'all' ||
            searchQuery) && (
            <button
              onClick={() => {
                setStageFilter('all');
                setPriorityFilter('all');
                setRegionFilter('all');
                setRepFilter('all');
                setRiskFilter('all');
                setSearchQuery('');
              }}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {selectedRowIds.length > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-indigo-900 px-4 py-2.5 text-xs text-white shadow-md animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-700 text-[11px] font-bold">
              {selectedRowIds.length}
            </span>
            <span className="font-semibold">Client records selected</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportToCSV}
              className="rounded-lg bg-indigo-800 px-2.5 py-1 text-xs font-medium hover:bg-indigo-700 transition-colors"
            >
              Export Selected ({selectedRowIds.length})
            </button>
            <button
              onClick={() => setSelectedRowIds([])}
              className="rounded-lg px-2 py-1 text-xs text-indigo-200 hover:text-white"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* Main Relational Database Table Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse">
            {/* Table Header */}
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none">
                {/* Select All Checkbox */}
                <th className="py-2.5 px-3 w-10 text-center border-r border-slate-200/60">
                  <input
                    type="checkbox"
                    checked={
                      processedLeads.length > 0 &&
                      selectedRowIds.length === processedLeads.length
                    }
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 h-3.5 w-3.5"
                  />
                </th>

                {/* ID Column */}
                {visibleColumns['id'] && (
                  <th
                    onClick={() => handleSort('id')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span># Record ID</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Client Name */}
                {visibleColumns['name'] && (
                  <th
                    onClick={() => handleSort('name')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Client / Contact</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Company / Account */}
                {visibleColumns['company'] && (
                  <th
                    onClick={() => handleSort('company')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Company / Account</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Email Address */}
                {visibleColumns['email'] && (
                  <th
                    onClick={() => handleSort('email')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Email Address</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Phone */}
                {visibleColumns['phone'] && (
                  <th className="py-2.5 px-3.5 border-r border-slate-200/60 whitespace-nowrap">
                    <span>Phone</span>
                  </th>
                )}

                {/* Stage */}
                {visibleColumns['status'] && (
                  <th
                    onClick={() => handleSort('status')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Stage</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Priority */}
                {visibleColumns['priority'] && (
                  <th
                    onClick={() => handleSort('priority')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Priority</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Deal Value */}
                {visibleColumns['estimated_value'] && (
                  <th
                    onClick={() => handleSort('estimated_value')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap text-right"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>Deal Value ($)</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Probability */}
                {visibleColumns['probability'] && (
                  <th
                    onClick={() => handleSort('probability')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Probability</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Expected Close Date */}
                {visibleColumns['expected_close_date'] && (
                  <th
                    onClick={() => handleSort('expected_close_date')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Close Date</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Region */}
                {visibleColumns['region'] && (
                  <th
                    onClick={() => handleSort('region')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Region</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Inbound Source */}
                {visibleColumns['source'] && (
                  <th className="py-2.5 px-3.5 border-r border-slate-200/60 whitespace-nowrap">
                    <span>Source</span>
                  </th>
                )}

                {/* Assigned Rep */}
                {visibleColumns['assigned_to_name'] && (
                  <th
                    onClick={() => handleSort('assigned_to_name')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Owner / Rep</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Risk */}
                {visibleColumns['risk_level'] && (
                  <th
                    onClick={() => handleSort('risk_level')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>AI Health / Risk</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Activity Logs */}
                {visibleColumns['activity_metrics'] && (
                  <th
                    onClick={() => handleSort('activity_metrics')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Activity Log</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Client Inquiry Message */}
                {visibleColumns['message'] && (
                  <th className="py-2.5 px-3.5 border-r border-slate-200/60 min-w-[200px]">
                    <span>Original Client Inquiry</span>
                  </th>
                )}

                {/* Ingest Date */}
                {visibleColumns['created_at'] && (
                  <th
                    onClick={() => handleSort('created_at')}
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border-r border-slate-200/60 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Created</span>
                      <ArrowUpDown className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                    </div>
                  </th>
                )}

                {/* Row Actions */}
                {visibleColumns['actions'] && (
                  <th className="py-2.5 px-3.5 sticky right-0 bg-slate-50 dark:bg-slate-800/50 text-center whitespace-nowrap">
                    <span>Actions</span>
                  </th>
                )}
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={ALL_COLUMNS.length + 1} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span className="text-xs font-semibold">Executing client database query...</span>
                    </div>
                  </td>
                </tr>
              ) : processedLeads.length === 0 ? (
                <tr>
                  <td colSpan={ALL_COLUMNS.length + 1} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Database className="h-8 w-8 text-slate-300" />
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No client records match the current query</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">Try adjusting your search criteria or resetting filters</p>
                    </div>
                  </td>
                </tr>
              ) : (
                processedLeads.map((lead, idx) => {
                  const isSelected = selectedRowIds.includes(lead.id);

                  return (
                    <tr
                      key={lead.id}
                      className={`group transition-colors hover:bg-indigo-50/40 ${
                        isSelected ? 'bg-indigo-50/70' : idx % 2 === 1 ? 'bg-slate-50/30' : 'bg-white'
                      }`}
                    >
                      {/* Checkbox */}
                      <td className={`${densityPadding} text-center border-r border-slate-100 dark:border-slate-800/60`}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(lead.id)}
                          className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 h-3.5 w-3.5"
                        />
                      </td>

                      {/* Record ID */}
                      {visibleColumns['id'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <button
                            onClick={() => setInspectLead(lead)}
                            className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                            title="Inspect database row details"
                          >
                            <span>#CLI-{String(lead.id).padStart(3, '0')}</span>
                          </button>
                        </td>
                      )}

                      {/* Client Name */}
                      {visibleColumns['name'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                              {lead.name.charAt(0).toUpperCase()}
                            </div>
                            <button
                              onClick={() => setInspectLead(lead)}
                              className="font-semibold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 text-left truncate max-w-[160px]"
                              title={`Inspect ${lead.name}`}
                            >
                              {lead.name}
                            </button>
                          </div>
                        </td>
                      )}

                      {/* Company */}
                      {visibleColumns['company'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-100">
                            <Building className="h-3 w-3 text-slate-400 dark:text-slate-500 shrink-0" />
                            <span className="font-medium truncate max-w-[150px]">
                              {lead.company_name_full || lead.company || '—'}
                            </span>
                          </div>
                        </td>
                      )}

                      {/* Email Address */}
                      {visibleColumns['email'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <div className="flex items-center gap-1.5">
                            <a
                              href={`mailto:${lead.email}`}
                              className="font-mono text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 truncate max-w-[160px]"
                              title={`Email ${lead.email}`}
                            >
                              {lead.email}
                            </a>
                            <button
                              onClick={() => handleCopy(lead.email, `email-${lead.id}`)}
                              className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 p-0.5"
                              title="Copy email to clipboard"
                            >
                              {copiedId === `email-${lead.id}` ? (
                                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </td>
                      )}

                      {/* Phone Number */}
                      {visibleColumns['phone'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap font-mono text-slate-600 dark:text-slate-300`}>
                          <div className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                            <a href={`tel:${lead.phone}`} className="hover:text-indigo-600 dark:hover:text-indigo-400">
                              {lead.phone}
                            </a>
                          </div>
                        </td>
                      )}

                      {/* Stage Dropdown / Pill */}
                      {visibleColumns['status'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <select
                            value={lead.status}
                            onChange={(e) =>
                              handleInlineStatusChange(lead.id, e.target.value as LeadStatus)
                            }
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border cursor-pointer focus:outline-hidden ${getStagePill(
                              lead.status
                            )}`}
                          >
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Demo Scheduled">Demo Scheduled</option>
                            <option value="Negotiation">Negotiation</option>
                            <option value="Closed Won">Closed Won</option>
                            <option value="Closed Lost">Closed Lost</option>
                          </select>
                        </td>
                      )}

                      {/* Priority */}
                      {visibleColumns['priority'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-[10px] uppercase tracking-wide border ${getPriorityBadge(
                              lead.priority
                            )}`}
                          >
                            {lead.priority || 'Medium'}
                          </span>
                        </td>
                      )}

                      {/* Deal Value ($) */}
                      {visibleColumns['estimated_value'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap text-right font-mono font-semibold text-slate-900 dark:text-white`}>
                          ${(lead.estimated_value || 0).toLocaleString()}
                        </td>
                      )}

                      {/* Win Probability (%) */}
                      {visibleColumns['probability'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 w-8">
                              {lead.probability ?? 50}%
                            </span>
                            <div className="w-14 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  (lead.probability ?? 50) >= 70
                                    ? 'bg-emerald-500'
                                    : (lead.probability ?? 50) >= 40
                                    ? 'bg-indigo-500'
                                    : 'bg-amber-500'
                                }`}
                                style={{ width: `${lead.probability ?? 50}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      )}

                      {/* Expected Close Date */}
                      {visibleColumns['expected_close_date'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap font-mono text-slate-600 dark:text-slate-300`}>
                          {lead.expected_close_date || '—'}
                        </td>
                      )}

                      {/* Region */}
                      {visibleColumns['region'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                            <MapPin className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                            {lead.region}
                          </span>
                        </td>
                      )}

                      {/* Inbound Source */}
                      {visibleColumns['source'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap text-slate-600 dark:text-slate-300`}>
                          {lead.source}
                        </td>
                      )}

                      {/* Assigned Rep */}
                      {visibleColumns['assigned_to_name'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          {lead.assigned_to_name ? (
                            <div className="flex items-center gap-1.5">
                              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                                {lead.assigned_to_name.charAt(0)}
                              </div>
                              <span className="text-slate-800 dark:text-slate-100 font-medium">
                                {lead.assigned_to_name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 italic">Unassigned</span>
                          )}
                        </td>
                      )}

                      {/* Risk */}
                      {visibleColumns['risk_level'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold border ${getRiskBadge(
                              lead.risk_level
                            )}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                lead.risk_level === 'High'
                                  ? 'bg-rose-500'
                                  : lead.risk_level === 'Medium'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                            />
                            {lead.risk_level || 'Low'}
                          </span>
                        </td>
                      )}

                      {/* Activity Metrics */}
                      {visibleColumns['activity_metrics'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap`}>
                          <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                            <span title={`${lead.notes_count || 0} interaction notes`}>
                              📝 {lead.notes_count || 0}
                            </span>
                            <span title={`${lead.emails_count || 0} dispatched emails`}>
                              ✉️ {lead.emails_count || 0}
                            </span>
                            <span title={`${lead.tasks_count || 0} tasks (${lead.pending_tasks_count || 0} pending)`}>
                              ✓ {lead.tasks_count || 0}
                            </span>
                          </div>
                        </td>
                      )}

                      {/* Client Inquiry Message */}
                      {visibleColumns['message'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60`}>
                          <p
                            className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-[240px]"
                            title={lead.message || 'No inquiry text provided'}
                          >
                            {lead.message || <span className="text-slate-400 dark:text-slate-500 italic">No notes</span>}
                          </p>
                        </td>
                      )}

                      {/* Ingest Date */}
                      {visibleColumns['created_at'] && (
                        <td className={`${densityPadding} border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap font-mono text-[11px] text-slate-500 dark:text-slate-400`}>
                          {new Date(lead.created_at).toLocaleDateString([], {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                      )}

                      {/* Row Actions */}
                      {visibleColumns['actions'] && (
                        <td className={`${densityPadding} sticky right-0 bg-white/95 backdrop-blur-2xs text-center whitespace-nowrap`}>
                          <div className="flex items-center justify-center gap-1">
                            {/* Inspect */}
                            <button
                              onClick={() => setInspectLead(lead)}
                              className="rounded p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                              title="Inspect Database Record"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>

                            {/* Email Client */}
                            <button
                              onClick={() => setEmailModalLead(lead)}
                              className="rounded p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                              title={`Draft AI Email to ${lead.name}`}
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </button>

                            {/* Quick Edit */}
                            <button
                              onClick={() => setEditLead(lead)}
                              className="rounded p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                              title="Edit Client Details"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>

                            {/* Jump to Lead Deal Page */}
                            <button
                              onClick={() => onNavigate('lead-detail', lead.id)}
                              className="rounded p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                              title="Open Full Pipeline Workspace"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Database Footer / Pagination Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50/90 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Showing {processedLeads.length} of {leads.length} total client records
            </span>
            {selectedRowIds.length > 0 && (
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                ({selectedRowIds.length} selected)
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Active SQL Engine: SQLite3 in-memory WAL with relational integrity
            </span>
          </div>
        </div>
      </div>

      {/* FLOATING BULK PRODUCTIVITY ACTION BAR */}
      {selectedRowIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl bg-slate-900 text-white px-5 py-3 shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2 border-r border-slate-700 pr-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold text-white">
              {selectedRowIds.length}
            </span>
            <span className="text-xs font-semibold whitespace-nowrap">Selected</span>
            <button
              onClick={() => setSelectedRowIds([])}
              className="text-slate-400 dark:text-slate-500 hover:text-white text-xs ml-1"
              title="Deselect all"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Bulk Stage */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Stage:</span>
              <select
                defaultValue=""
                disabled={isBulkUpdating}
                onChange={(e) => {
                  if (e.target.value) {
                    executeBulkUpdate({ status: e.target.value });
                    e.target.value = '';
                  }
                }}
                className="rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-white focus:outline-none cursor-pointer"
              >
                <option value="">Move stage...</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Demo Scheduled">Demo Scheduled</option>
                <option value="Negotiation">Negotiation</option>
                <option value="Closed Won">Closed Won</option>
                <option value="Closed Lost">Closed Lost</option>
              </select>
            </div>

            {/* Bulk Rep (Admin) */}
            {isAdmin && employees.length > 0 && (
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Rep:</span>
                <select
                  defaultValue=""
                  disabled={isBulkUpdating}
                  onChange={(e) => {
                    if (e.target.value !== '') {
                      const repVal = e.target.value === 'null' ? null : Number(e.target.value);
                      executeBulkUpdate({ assigned_to: repVal });
                      e.target.value = '';
                    }
                  }}
                  className="rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-white focus:outline-none cursor-pointer"
                >
                  <option value="">Assign rep...</option>
                  <option value="null">Unassign (Pool)</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.region})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Bulk Priority */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Priority:</span>
              <select
                defaultValue=""
                disabled={isBulkUpdating}
                onChange={(e) => {
                  if (e.target.value) {
                    executeBulkUpdate({ priority: e.target.value });
                    e.target.value = '';
                  }
                }}
                className="rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-white focus:outline-none cursor-pointer"
              >
                <option value="">Set priority...</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {/* Bulk Task */}
            <button
              onClick={() => setShowBulkTaskModal(true)}
              disabled={isBulkUpdating}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-500 transition-colors shadow-2xs"
            >
              <Calendar className="h-3 w-3" />
              <span>Schedule Follow-up</span>
            </button>

            {/* Export Selected */}
            <button
              onClick={exportToCSV}
              disabled={isBulkUpdating}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
            >
              <FileSpreadsheet className="h-3 w-3 text-emerald-400" />
              <span>Export CSV</span>
            </button>
          </div>

          {isBulkUpdating && (
            <Loader2 className="h-4 w-4 animate-spin text-indigo-400 ml-2" />
          )}
        </div>
      )}

      {/* BULK TASK SCHEDULE MODAL */}
      {showBulkTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  <Calendar className="h-3 w-3" />
                  <span>Bulk Task Scheduler</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  Schedule Task Across {selectedRowIds.length} Accounts
                </h3>
              </div>
              <button
                onClick={() => setShowBulkTaskModal(false)}
                className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bulkTaskTitle.trim()) return;
                executeBulkUpdate({
                  add_task: {
                    title: bulkTaskTitle.trim(),
                    due_date: bulkTaskDueDate,
                    priority: 'medium',
                  },
                });
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Task Description</label>
                <input
                  type="text"
                  required
                  value={bulkTaskTitle}
                  onChange={(e) => setBulkTaskTitle(e.target.value)}
                  placeholder="e.g. Q3 Commercial Check-in & Review"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={bulkTaskDueDate}
                  onChange={(e) => setBulkTaskDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBulkTaskModal(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBulkUpdating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50"
                >
                  {isBulkUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>Schedule for {selectedRowIds.length} Accounts</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD INSPECTOR SIDE DRAWER */}
      {inspectLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-2xs">
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col h-full overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-mono text-xs font-bold">
                  CLI
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Record #CLI-{String(inspectLead.id).padStart(3, '0')}
                    </h2>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${getStagePill(inspectLead.status)}`}>
                      {inspectLead.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{inspectLead.name} • {inspectLead.company || 'Private Client'}</p>
                </div>
              </div>
              <button
                onClick={() => setInspectLead(null)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content Dossier */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Primary Identity Box */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Client Contact Payload
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Full Name</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{inspectLead.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Company / Organization</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{inspectLead.company_name_full || inspectLead.company || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Email Address</span>
                    <a href={`mailto:${inspectLead.email}`} className="font-mono text-indigo-600 dark:text-indigo-400 hover:underline">
                      {inspectLead.email}
                    </a>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Direct Phone</span>
                    <a href={`tel:${inspectLead.phone}`} className="font-mono text-slate-800 dark:text-slate-100 hover:underline">
                      {inspectLead.phone}
                    </a>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Sales Territory</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{inspectLead.region}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Inbound Lead Source</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{inspectLead.source}</span>
                  </div>
                </div>
              </div>

              {/* Commercial Metrics Box */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Financials & Forecasting
                </p>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Deal Value</span>
                    <span className="text-base font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      ${(inspectLead.estimated_value || 0).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Win Probability</span>
                    <span className="text-base font-bold font-mono text-indigo-700 dark:text-indigo-300">
                      {inspectLead.probability ?? 50}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Priority Level</span>
                    <span className={`inline-block mt-0.5 rounded px-2 py-0.5 text-[10px] border ${getPriorityBadge(inspectLead.priority)}`}>
                      {inspectLead.priority || 'Medium'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Target Close</span>
                    <span className="font-mono text-slate-800 dark:text-slate-100">{inspectLead.expected_close_date || 'Unscheduled'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Assigned Owner</span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{inspectLead.assigned_to_name || 'Unassigned'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Risk Factor</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{inspectLead.risk_level || 'Low'}</span>
                  </div>
                </div>
              </div>

              {/* Verbatim Inbound Client Inquiry */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Original Client Message / Requirements
                  </p>
                  <button
                    onClick={() => handleCopy(inspectLead.message || '', 'inquiry-msg')}
                    className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    {copiedId === 'inquiry-msg' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedId === 'inquiry-msg' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-sans border border-slate-100 dark:border-slate-800/60">
                  {inspectLead.message || <span className="text-slate-400 dark:text-slate-500 italic">No inquiry message provided.</span>}
                </div>
              </div>

              {/* Telemetry Counter */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-center">
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">Activity Notes</span>
                  <span className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">{inspectLead.notes_count || 0}</span>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-center">
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">Sent Emails</span>
                  <span className="text-base font-bold font-mono text-indigo-600 dark:text-indigo-400">{inspectLead.emails_count || 0}</span>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-center">
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">Action Tasks</span>
                  <span className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">{inspectLead.tasks_count || 0}</span>
                </div>
              </div>

              {/* Raw JSON Schema / Record Inspector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Raw Database Row (JSON)
                  </span>
                  <button
                    onClick={() => handleCopy(JSON.stringify(inspectLead, null, 2), 'raw-json')}
                    className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    {copiedId === 'raw-json' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>Copy JSON</span>
                  </button>
                </div>
                <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-emerald-400 border border-slate-800">
                  {JSON.stringify(inspectLead, null, 2)}
                </pre>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="border-t border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2">
              <button
                onClick={() => {
                  const leadToEmail = inspectLead;
                  setInspectLead(null);
                  setEmailModalLead(leadToEmail);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Send Client Email</span>
              </button>

              <button
                onClick={() => {
                  const leadToEdit = inspectLead;
                  setInspectLead(null);
                  setEditLead(leadToEdit);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <Edit className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>Edit Fields</span>
              </button>

              <button
                onClick={() => {
                  onNavigate('lead-detail', inspectLead.id);
                  setInspectLead(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
              >
                <span>Open Full Deal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK EDIT MODAL */}
      {editLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-100 dark:border-slate-800/60 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Edit className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Client Record #CLI-{String(editLead.id).padStart(3, '0')}
                </h3>
              </div>
              <button onClick={() => setEditLead(null)} className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Client Name *</label>
                  <input
                    type="text"
                    required
                    value={editLead.name}
                    onChange={(e) => setEditLead({ ...editLead, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Company / Account</label>
                  <input
                    type="text"
                    value={editLead.company || ''}
                    onChange={(e) => setEditLead({ ...editLead, company: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={editLead.email}
                    onChange={(e) => setEditLead({ ...editLead, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editLead.phone}
                    onChange={(e) => setEditLead({ ...editLead, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Stage</label>
                  <select
                    value={editLead.status}
                    onChange={(e) => setEditLead({ ...editLead, status: e.target.value as LeadStatus })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Demo Scheduled">Demo Scheduled</option>
                    <option value="Negotiation">Negotiation</option>
                    <option value="Closed Won">Closed Won</option>
                    <option value="Closed Lost">Closed Lost</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Priority</label>
                  <select
                    value={editLead.priority || 'Medium'}
                    onChange={(e) => setEditLead({ ...editLead, priority: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Region</label>
                  <select
                    value={editLead.region}
                    onChange={(e) => setEditLead({ ...editLead, region: e.target.value as LeadRegion })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="West">West</option>
                    <option value="East">East</option>
                    <option value="North">North</option>
                    <option value="South">South</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Value ($)</label>
                  <input
                    type="number"
                    value={editLead.estimated_value || 0}
                    onChange={(e) => setEditLead({ ...editLead, estimated_value: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-mono focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Prob (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editLead.probability ?? 50}
                    onChange={(e) => setEditLead({ ...editLead, probability: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-mono focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Close Date</label>
                  <input
                    type="date"
                    value={editLead.expected_close_date || ''}
                    onChange={(e) => setEditLead({ ...editLead, expected_close_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-mono focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Assigned Rep / Owner</label>
                  <select
                    value={editLead.assigned_to ? String(editLead.assigned_to) : ''}
                    onChange={(e) =>
                      setEditLead({
                        ...editLead,
                        assigned_to: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="">Unassigned</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={String(emp.id)}>
                        {emp.name} ({emp.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Client Inquiry / Notes</label>
                <textarea
                  rows={3}
                  value={editLead.message || ''}
                  onChange={(e) => setEditLead({ ...editLead, message: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setEditLead(null)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {editSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>Save Database Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INSERT NEW CLIENT MODAL */}
      {showInsertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-100 dark:border-slate-800/60 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Insert Client Record into Database
                </h3>
              </div>
              <button
                onClick={() => setShowInsertModal(false)}
                className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Client Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={newClientForm.name}
                    onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Company / Organization</label>
                  <input
                    type="text"
                    placeholder="e.g. Acme Health Corp"
                    value={newClientForm.company}
                    onChange={(e) => setNewClientForm({ ...newClientForm, company: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Client Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="client@acme.com"
                    value={newClientForm.email}
                    onChange={(e) => setNewClientForm({ ...newClientForm, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+1 (555) 234-5678"
                    value={newClientForm.phone}
                    onChange={(e) => setNewClientForm({ ...newClientForm, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-medium focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Initial Stage</label>
                  <select
                    value={newClientForm.status}
                    onChange={(e) => setNewClientForm({ ...newClientForm, status: e.target.value as LeadStatus })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Demo Scheduled">Demo Scheduled</option>
                    <option value="Negotiation">Negotiation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Priority</label>
                  <select
                    value={newClientForm.priority}
                    onChange={(e) => setNewClientForm({ ...newClientForm, priority: e.target.value as any })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Region</label>
                  <select
                    value={newClientForm.region}
                    onChange={(e) => setNewClientForm({ ...newClientForm, region: e.target.value as LeadRegion })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="West">West</option>
                    <option value="East">East</option>
                    <option value="North">North</option>
                    <option value="South">South</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Est. Value ($)</label>
                  <input
                    type="number"
                    value={newClientForm.estimated_value}
                    onChange={(e) => setNewClientForm({ ...newClientForm, estimated_value: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-mono focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Win Prob (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newClientForm.probability}
                    onChange={(e) => setNewClientForm({ ...newClientForm, probability: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-mono focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Target Close</label>
                  <input
                    type="date"
                    value={newClientForm.expected_close_date}
                    onChange={(e) => setNewClientForm({ ...newClientForm, expected_close_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs font-mono focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Assign Ownership</label>
                  <select
                    value={newClientForm.assigned_to}
                    onChange={(e) => setNewClientForm({ ...newClientForm, assigned_to: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="">Auto-Assign via Territory Rules</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={String(emp.id)}>
                        {emp.name} ({emp.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Client Inbound Message / Notes</label>
                <textarea
                  rows={3}
                  placeholder="Paste verbatim inquiry requirements, project scope, or client inquiry notes..."
                  value={newClientForm.message}
                  onChange={(e) => setNewClientForm({ ...newClientForm, message: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-xs focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setShowInsertModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={insertSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {insertSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>Insert Row</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Contextual Email Copilot Modal */}
      {emailModalLead && (
        <AIDraftEmailModal
          isOpen={!!emailModalLead}
          onClose={() => setEmailModalLead(null)}
          leadId={emailModalLead.id}
          leadName={emailModalLead.name}
          leadCompany={emailModalLead.company_name_full || emailModalLead.company || ''}
          leadEmail={emailModalLead.email}
          currentStage={emailModalLead.status}
          onEmailSent={() => {
            fetchData();
            showToast(`Email delivered directly to ${emailModalLead.email}`);
          }}
        />
      )}
    </div>
  );
};
