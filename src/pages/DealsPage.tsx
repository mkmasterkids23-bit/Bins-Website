import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Filter,
  DollarSign,
  Calendar,
  Building,
  User,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Briefcase,
  AlertCircle,
  MoreHorizontal,
  LayoutGrid,
  List,
  Table2,
  KanbanSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { scopeMatches, subscribeDataChanged } from '../utils/liveSync';
import { Lead, LeadStatus, User as UserType } from '../types';

interface DealsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
}

const STAGES: { key: LeadStatus; label: string; headerColor: string; badgeColor: string }[] = [
  { key: 'New', label: 'New Inquiries', headerColor: 'border-t-blue-500', badgeColor: 'bg-blue-50 text-blue-700' },
  { key: 'Contacted', label: 'Contacted', headerColor: 'border-t-amber-500', badgeColor: 'bg-amber-50 text-amber-700' },
  { key: 'Demo Scheduled', label: 'Demo Scheduled', headerColor: 'border-t-purple-500', badgeColor: 'bg-purple-50 text-purple-700' },
  { key: 'Negotiation', label: 'Negotiation', headerColor: 'border-t-indigo-500', badgeColor: 'bg-indigo-50 text-indigo-700' },
  { key: 'Closed Won', label: 'Closed Won', headerColor: 'border-t-emerald-500', badgeColor: 'bg-emerald-50 text-emerald-700' },
  { key: 'Closed Lost', label: 'Closed Lost', headerColor: 'border-t-slate-400', badgeColor: 'bg-slate-100 text-slate-600' },
];

export const DealsPage: React.FC<DealsPageProps> = ({ onNavigate }) => {
  const { user, authFetch } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Deals can be inspected four ways. Kanban is the default because it is
  // the primary way the team moves deals between stages.
  type DealsViewMode = 'kanban' | 'list' | 'table' | 'card';
  const [viewMode, setViewMode] = useState<DealsViewMode>('kanban');

  const VIEW_OPTIONS: { id: DealsViewMode; label: string; icon: typeof KanbanSquare }[] = [
    { id: 'kanban', label: 'Kanban', icon: KanbanSquare },
    { id: 'list', label: 'List', icon: List },
    { id: 'table', label: 'Table', icon: Table2 },
    { id: 'card', label: 'Cards', icon: LayoutGrid },
  ];

  // New deal modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newDealTitle, setNewDealTitle] = useState('');
  const [newDealEmail, setNewDealEmail] = useState('');
  const [newDealCompany, setNewDealCompany] = useState('');
  const [newDealValue, setNewDealValue] = useState('25000');
  const [newDealRegion, setNewDealRegion] = useState('North');
  const [submittingDeal, setSubmittingDeal] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchDeals = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/leads');
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error('Failed to fetch deals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeals();
  }, []);

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) fetchDeals();
      }),
    [authFetch]
  );

  const handleStageChange = async (leadId: number, newStatus: LeadStatus) => {
    try {
      const res = await authFetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        showToast(`Deal moved to ${newStatus} (Automations triggered)`);
        setLeads((prev) =>
          prev.map((ld) => (ld.id === leadId ? { ...ld, status: newStatus } : ld))
        );
      } else {
        showToast('Failed to update stage');
      }
    } catch (err) {
      console.error('Error changing stage:', err);
      showToast('Network error updating deal stage');
    }
  };

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealTitle.trim() || !newDealEmail.trim()) return;

    try {
      setSubmittingDeal(true);
      const res = await authFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name: newDealTitle.trim(),
          email: newDealEmail.trim(),
          company: newDealCompany.trim() || null,
          estimated_value: parseInt(newDealValue, 10) || 20000,
          region: newDealRegion,
          message: 'Manually created in Deals Pipeline.',
        }),
      });

      if (res.ok) {
        showToast('Deal created and automated follow-up scheduled!');
        setIsModalOpen(false);
        setNewDealTitle('');
        setNewDealEmail('');
        setNewDealCompany('');
        fetchDeals();
      } else {
        showToast('Failed to create deal.');
      }
    } catch (err) {
      showToast('Error creating deal.');
    } finally {
      setSubmittingDeal(false);
    }
  };

  const filteredLeads = leads.filter((ld) => {
    const q = searchQuery.toLowerCase();
    return (
      ld.name.toLowerCase().includes(q) ||
      (ld.company && ld.company.toLowerCase().includes(q)) ||
      ld.email.toLowerCase().includes(q)
    );
  });

  const totalDealsValue = filteredLeads.reduce(
    (acc, ld) => acc + (Number(ld.estimated_value) || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Deals Pipeline</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage opportunities across pipeline stages. Total pipeline: ${totalDealsValue.toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View mode toggle: Kanban / List / Table / Cards */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 shadow-xs">
            {VIEW_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = viewMode === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setViewMode(opt.id)}
                  title={`${opt.label} view`}
                  id={`deals-view-${opt.id}`}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search bar */}
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="Search deals or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-xs outline-hidden"
            />
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Deal</span>
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      {viewMode === 'kanban' && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-start overflow-x-auto pb-4">
        {STAGES.map((col) => {
          const colLeads = filteredLeads.filter((ld) => ld.status === col.key);
          const colTotal = colLeads.reduce(
            (acc, ld) => acc + (Number(ld.estimated_value) || 0),
            0
          );

          return (
            <div
              key={col.key}
              className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3 flex flex-col min-h-[500px] border-t-4 ${col.headerColor}`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/80">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                    {col.label}
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    ${colTotal.toLocaleString()}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-full">
                  {colLeads.length}
                </span>
              </div>

              {/* Deal Cards */}
              <div className="space-y-3 flex-1">
                {colLeads.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                    No deals
                  </div>
                ) : (
                  colLeads.map((deal) => (
                    <div
                      key={deal.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-md transition-all group cursor-pointer"
                      onClick={() => onNavigate('lead-detail', deal.id)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors line-clamp-1">
                          {deal.name}
                        </h4>
                        <span className="text-xs font-bold text-slate-900 dark:text-white shrink-0">
                          ${Number(deal.estimated_value || 0).toLocaleString()}
                        </span>
                      </div>

                      {deal.company && (
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <Building className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
                          <span className="truncate">{deal.company}</span>
                        </div>
                      )}

                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[90px]">
                          {deal.assigned_to_name ? deal.assigned_to_name.split(' ')[0] : 'Unassigned'}
                        </span>

                        {/* Move stage selector */}
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0"
                        >
                          <select
                            value={deal.status}
                            onChange={(e) =>
                              handleStageChange(deal.id, e.target.value as LeadStatus)
                            }
                            className="text-[10px] font-semibold bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer outline-hidden"
                          >
                            {STAGES.map((s) => (
                              <option key={s.key} value={s.key}>
                                → {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Empty state shared by the list / table / card views */}
      {viewMode !== 'kanban' && filteredLeads.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-16 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">No deals found</p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            {searchQuery ? 'Try a different search term.' : 'Add your first deal to get started.'}
          </p>
        </div>
      )}

      {/* List view: compact single-line rows in pipeline order */}
      {viewMode === 'list' && filteredLeads.length > 0 && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          {filteredLeads.map((deal) => {
            const stage = STAGES.find((s) => s.key === deal.status);
            return (
              <button
                key={deal.id}
                onClick={() => onNavigate('lead-detail', deal.id)}
                className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{deal.name}</p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {deal.company || 'No company'}
                    {deal.assigned_to_name ? ` · ${deal.assigned_to_name}` : ''}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${stage?.badgeColor ?? 'bg-slate-100 text-slate-600'}`}>
                  {stage?.label ?? deal.status}
                </span>
                <span className="w-24 shrink-0 text-right text-xs font-bold text-slate-900 dark:text-white">
                  ${Number(deal.estimated_value || 0).toLocaleString()}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
              </button>
            );
          })}
        </div>
      )}

      {/* Table view: aligned columns for scanning and export-style reading */}
      {viewMode === 'table' && filteredLeads.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50">
              <tr>
                {['Deal', 'Company', 'Stage', 'Owner', 'Value', 'Region'].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLeads.map((deal) => {
                const stage = STAGES.find((s) => s.key === deal.status);
                return (
                  <tr
                    key={deal.id}
                    onClick={() => onNavigate('lead-detail', deal.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <td className="px-4 py-3 text-xs font-semibold text-slate-900 dark:text-white">{deal.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{deal.company || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${stage?.badgeColor ?? 'bg-slate-100 text-slate-600'}`}>
                        {stage?.label ?? deal.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {deal.assigned_to_name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-900 dark:text-white">
                      ${Number(deal.estimated_value || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{deal.region || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Card view: responsive grid of rich deal cards */}
      {viewMode === 'card' && filteredLeads.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredLeads.map((deal) => {
            const stage = STAGES.find((s) => s.key === deal.status);
            return (
              <div
                key={deal.id}
                onClick={() => onNavigate('lead-detail', deal.id)}
                className="group cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs transition-all hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="line-clamp-1 text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600">
                    {deal.name}
                  </h4>
                  <span className="shrink-0 text-xs font-bold text-slate-900 dark:text-white">
                    ${Number(deal.estimated_value || 0).toLocaleString()}
                  </span>
                </div>

                {deal.company && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Building className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
                    <span className="truncate">{deal.company}</span>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${stage?.badgeColor ?? 'bg-slate-100 text-slate-600'}`}>
                    {stage?.label ?? deal.status}
                  </span>
                  {deal.region && (
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      {deal.region}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2.5 text-[11px]">
                  <span className="flex items-center gap-1.5 truncate text-slate-500 dark:text-slate-400">
                    <User className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
                    {deal.assigned_to_name || 'Unassigned'}
                  </span>

                  {/* Move stage selector */}
                  <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                    <select
                      value={deal.status}
                      onChange={(e) => handleStageChange(deal.id, e.target.value as LeadStatus)}
                      className="cursor-pointer rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200 outline-hidden hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {STAGES.map((s) => (
                        <option key={s.key} value={s.key}>
                          → {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Deal Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Create New Deal</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Add a deal to the pipeline. Automation will create an initial follow-up task.
            </p>

            <form onSubmit={handleCreateDeal} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Contact / Deal Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Sarah Chen"
                  value={newDealTitle}
                  onChange={(e) => setNewDealTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Work Email *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g., sarah@company.com"
                  value={newDealEmail}
                  onChange={(e) => setNewDealEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Company</label>
                  <input
                    type="text"
                    placeholder="e.g., Quantum Labs"
                    value={newDealCompany}
                    onChange={(e) => setNewDealCompany(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Deal Value ($)</label>
                  <input
                    type="number"
                    value={newDealValue}
                    onChange={(e) => setNewDealValue(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Region</label>
                <select
                  value={newDealRegion}
                  onChange={(e) => setNewDealRegion(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="North">North America</option>
                  <option value="West">West Territory</option>
                  <option value="East">East Territory</option>
                  <option value="South">South Region</option>
                  <option value="Other">International</option>
                </select>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDeal}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submittingDeal ? 'Creating...' : 'Create Deal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
