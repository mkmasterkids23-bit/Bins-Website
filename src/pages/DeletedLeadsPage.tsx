import React, { useState, useEffect } from 'react';
import {
  Search,
  Building,
  ArrowRight,
  MessageSquare,
  Mail,
  Trash2,
  Undo2,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface DeletedLead {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  region: string;
  source: string;
  status: string;
  priority: string;
  assigned_to: number | null;
  assigned_to_name: string | null;
  assigned_to_email: string | null;
  estimated_value: number;
  deleted_at: string;
  created_at: string;
  notes_count?: number;
  emails_count?: number;
}

interface DeletedLeadsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
}

const DeletedLeadsPage: React.FC<DeletedLeadsPageProps> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const [leads, setLeads] = useState<DeletedLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchDeletedLeads = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/leads/deleted');
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error('Failed to fetch deleted leads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeletedLeads();
  }, []);

  const handleRestore = async (leadId: number, leadName: string) => {
    if (!confirm(`Restore "${leadName}" to active leads?`)) return;
    try {
      const res = await authFetch(`/api/leads/${leadId}/restore`, { method: 'PATCH' });
      if (res.ok) {
        setLeads((prev) => prev.filter((l) => l.id !== leadId));
        showToast(`"${leadName}" restored successfully`);
      }
    } catch (err) {
      console.error('Failed to restore lead:', err);
    }
  };

  const filteredLeads = leads.filter(
    (lead) =>
      lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (lead.company && lead.company.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-rose-500 dark:text-rose-400" />
            Deleted Leads
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {leads.length} deleted lead{leads.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={fetchDeletedLeads}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
        <input
          type="text"
          placeholder="Search deleted leads..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-sm">Loading...</div>
      ) : filteredLeads.length === 0 ? (
        <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-sm">
          {searchQuery ? 'No deleted leads match your search.' : 'No deleted leads.'}
        </div>
      ) : (
        <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Contact</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Company</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Priority</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Est. Value</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Region</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Assignee</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Deleted At</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                  {/* Contact */}
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900 dark:text-white">{lead.name}</div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-2">
                      <span>{lead.email}</span>
                      {lead.phone && <span className="font-mono">{lead.phone}</span>}
                    </div>
                  </td>

                  {/* Company */}
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1">
                      {lead.company ? (
                        <>
                          <Building className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                          {lead.company}
                        </>
                      ) : '—'}
                    </span>
                  </td>

                  {/* Priority */}
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      lead.priority === 'High'
                        ? 'bg-rose-50 text-rose-700 dark:text-rose-300 border border-rose-200'
                        : lead.priority === 'Low'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-amber-50 text-amber-700 dark:text-amber-300 border border-amber-200'
                    }`}>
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

                  {/* Assignee */}
                  <td className="py-3 px-4">
                    <span className={`text-xs ${lead.assigned_to_name ? 'text-slate-700 font-medium' : 'text-amber-600 font-semibold'}`}>
                      {lead.assigned_to_name || 'Unassigned'}
                    </span>
                  </td>

                  {/* Deleted At */}
                  <td className="py-3 px-4">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(lead.deleted_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleRestore(lead.id, lead.name)}
                        className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 transition-colors inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-lg px-2.5 py-1 hover:bg-emerald-100 dark:hover:bg-emerald-500/15"
                        title="Restore lead"
                      >
                        <Undo2 className="h-3 w-3" />
                        Restore
                      </button>
                      <button
                        onClick={() => onNavigate('lead-detail', lead.id)}
                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 transition-colors inline-flex items-center gap-1"
                        title="View lead details"
                      >
                        View
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DeletedLeadsPage;
