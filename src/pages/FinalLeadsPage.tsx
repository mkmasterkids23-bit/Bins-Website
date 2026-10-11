import React, { useState, useEffect } from 'react';
import {
  Search,
  Building,
  ArrowRight,
  Star,
  StarOff,
  RefreshCw,
  BadgeCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface FinalLead {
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
  updated_at: string;
  created_at: string;
  notes_count?: number;
  emails_count?: number;
}

interface FinalLeadsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
  onChanged?: () => void;
}

const FinalLeadsPage: React.FC<FinalLeadsPageProps> = ({ onNavigate, onChanged }) => {
  const { authFetch } = useAuth();
  const [leads, setLeads] = useState<FinalLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchFinalLeads = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/leads/final');
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error('Failed to fetch final leads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinalLeads();
  }, []);

  const handleRemove = async (leadId: number, leadName: string) => {
    if (!confirm(`Remove "${leadName}" from Final Leads? It stays in All Leads.`)) return;
    try {
      const res = await authFetch(`/api/leads/${leadId}/final`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_final: false }),
      });
      if (res.ok) {
        setLeads((prev) => prev.filter((l) => l.id !== leadId));
        showToast(`"${leadName}" removed from Final Leads`);
        onChanged?.();
      }
    } catch (err) {
      console.error('Failed to remove final lead:', err);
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

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 text-amber-500 dark:text-amber-400" />
            Final Leads
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {leads.length} lead{leads.length !== 1 ? 's' : ''} picked by admin to work on
          </p>
        </div>
        <button
          onClick={fetchFinalLeads}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 border border-slate-200 rounded-lg px-3 py-1.5 hover:border-indigo-300 transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search final leads by name, email, or company..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-indigo-600 border-t-transparent" />
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <Star className="h-8 w-8 mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No final leads yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Go to All Leads and click the star on any lead you want to work on.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Lead</th>
                <th className="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Priority</th>
                <th className="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Value</th>
                <th className="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Region</th>
                <th className="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Assignee</th>
                <th className="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">Stage</th>
                <th className="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-sm text-slate-900">{lead.name}</div>
                    <div className="text-[11px] text-slate-500">{lead.email}</div>
                    {lead.company && (
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Building className="h-3 w-3 shrink-0" />
                        {lead.company}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      {lead.priority || 'Medium'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900">
                      ${(lead.estimated_value || 15000).toLocaleString()}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {lead.region}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-xs text-slate-700 font-medium">
                      {lead.assigned_to_name || 'Unassigned'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold">
                      {lead.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleRemove(lead.id, lead.name)}
                        className="text-xs font-medium text-slate-500 hover:text-rose-600 inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 hover:bg-rose-50 hover:border-rose-200"
                        title="Remove from Final Leads (stays in All Leads)"
                      >
                        <StarOff className="h-3 w-3" />
                        Remove
                      </button>
                      <button
                        onClick={() => onNavigate('lead-detail', lead.id)}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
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

export default FinalLeadsPage;

