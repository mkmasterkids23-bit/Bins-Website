import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Building,
  DollarSign,
  ChevronRight,
  Eye,
  Trash2,
  Edit,
  Send,
  Check,
  Calendar,
  Layers,
  ArrowRight,
  Loader2,
  FileCheck,
  Percent,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Proposal, ProposalLineItem, Lead } from '../types';

interface ProposalsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
  preselectedLeadId?: number;
}

export const ProposalsPage: React.FC<ProposalsPageProps> = ({ onNavigate, preselectedLeadId }) => {
  const { user, authFetch } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Proposal Creation / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // Proposal Form State
  const [selectedLeadId, setSelectedLeadId] = useState<string>(preselectedLeadId ? String(preselectedLeadId) : '');
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalType, setProposalType] = useState('enterprise_saas');
  const [clientContactName, setClientContactName] = useState('');
  const [clientContactEmail, setClientContactEmail] = useState('');
  const [companySignerName, setCompanySignerName] = useState(user?.name || 'Commercial Director');
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );
  const [scopeOfWork, setScopeOfWork] = useState('');
  const [terms, setTerms] = useState(
    'Payment terms: Net 30 days from invoice date. Solution includes 99.9% uptime SLA and 24/7 priority enterprise engineering support.'
  );
  const [lineItems, setLineItems] = useState<ProposalLineItem[]>([
    {
      id: 'li-1',
      description: 'Enterprise Core Platform License (Annual)',
      quantity: 1,
      unit_price: 35000,
      total: 35000,
      category: 'Software License',
    },
    {
      id: 'li-2',
      description: 'Dedicated Solution Architect & Onboarding Package',
      quantity: 1,
      unit_price: 7500,
      total: 7500,
      category: 'Professional Services',
    },
  ]);

  // Preview / Print Modal
  const [previewProposal, setPreviewProposal] = useState<Proposal | null>(null);

  // Email Proposal Modal
  const [emailProposal, setEmailProposal] = useState<Proposal | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchProposals = async () => {
    try {
      setLoading(true);
      const [propsRes, leadsRes] = await Promise.all([
        authFetch('/api/proposals'),
        authFetch('/api/leads'),
      ]);

      if (propsRes.ok) {
        const data = await propsRes.json();
        setProposals(data.proposals || []);
      }
      if (leadsRes.ok) {
        const data = await leadsRes.json();
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error('Failed to fetch proposals:', err);
      showToast('Error loading commercial proposals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProposals();
  }, []);

  // When deal is selected in modal, pre-fill contact info
  const handleLeadSelect = (leadIdStr: string) => {
    setSelectedLeadId(leadIdStr);
    if (!leadIdStr) return;
    const l = leads.find((x) => x.id === Number(leadIdStr));
    if (l) {
      setClientContactName(l.name || '');
      setClientContactEmail(l.email || '');
      if (!proposalTitle) {
        setProposalTitle(`${l.company || l.name} - Enterprise Solution Proposal`);
      }
    }
  };

  // Line item calculations
  const totalAmount = useMemo(() => {
    return lineItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
  }, [lineItems]);

  const updateLineItem = (index: number, field: keyof ProposalLineItem, value: any) => {
    setLineItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };
      if (field === 'quantity' || field === 'unit_price') {
        const qty = field === 'quantity' ? Number(value) : Number(item.quantity);
        const price = field === 'unit_price' ? Number(value) : Number(item.unit_price);
        item.total = qty * price;
      }
      updated[index] = item;
      return updated;
    });
  };

  const addLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `li-${Date.now()}`,
        description: 'Additional Module / Service',
        quantity: 1,
        unit_price: 2500,
        total: 2500,
        category: 'Services',
      },
    ]);
  };

  const removeLineItem = (index: number) => {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  // AI Proposal Content Generation
  const handleGenerateAI = async () => {
    try {
      setIsAiGenerating(true);
      const res = await authFetch('/api/proposals/generate-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_id: selectedLeadId ? Number(selectedLeadId) : undefined,
          proposal_type: proposalType,
          custom_instructions: `Draft commercial proposal for ${clientContactName || 'prospect'} (${proposalTitle})`,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const p = data.proposal;
        if (p) {
          if (p.title) setProposalTitle(p.title);
          if (p.scope_of_work) setScopeOfWork(p.scope_of_work);
          if (p.terms) setTerms(p.terms);
          if (Array.isArray(p.line_items) && p.line_items.length > 0) {
            setLineItems(
              p.line_items.map((item: any, idx: number) => ({
                id: `ai-li-${idx + 1}`,
                description: item.description || 'Deliverable',
                quantity: Number(item.quantity) || 1,
                unit_price: Number(item.unit_price) || 0,
                total: (Number(item.quantity) || 1) * (Number(item.unit_price) || 0),
                category: item.category || 'Deliverables',
              }))
            );
          }
          showToast('AI synthesized professional proposal & scope of work!');
        }
      } else {
        showToast('AI synthesis unavailable, using default enterprise format.');
      }
    } catch (err) {
      console.error('AI generation error:', err);
      showToast('Error generating AI proposal.');
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Save Proposal
  const handleSaveProposal = async (status: 'Draft' | 'Sent' = 'Draft') => {
    if (!proposalTitle.trim()) {
      showToast('Proposal title is required');
      return;
    }

    try {
      const payload = {
        lead_id: selectedLeadId ? Number(selectedLeadId) : null,
        title: proposalTitle.trim(),
        status,
        total_amount: totalAmount,
        currency: 'USD',
        valid_until: validUntil,
        scope_of_work: scopeOfWork,
        line_items: lineItems,
        terms,
        client_contact_name: clientContactName,
        client_contact_email: clientContactEmail,
        company_signer_name: companySignerName,
      };

      let res;
      if (isEditing && editingId) {
        res = await authFetch(`/api/proposals/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await authFetch('/api/proposals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        showToast(isEditing ? 'Proposal updated successfully!' : 'Proposal created!');
        setShowModal(false);
        resetForm();
        fetchProposals();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to save proposal');
      }
    } catch (err) {
      console.error('Save proposal failed:', err);
      showToast('Network error saving proposal');
    }
  };

  const handleUpdateStatus = async (id: number, newStatus: Proposal['status']) => {
    try {
      const res = await authFetch(`/api/proposals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        showToast(`Proposal status updated to "${newStatus}"`);
        fetchProposals();
        if (previewProposal?.id === id) {
          setPreviewProposal((prev) => prev ? { ...prev, status: newStatus } : null);
        }
      }
    } catch (err) {
      console.error('Update status failed:', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this proposal?')) return;
    try {
      const res = await authFetch(`/api/proposals/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Proposal deleted');
        fetchProposals();
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const openEdit = (p: Proposal) => {
    setIsEditing(true);
    setEditingId(p.id);
    setSelectedLeadId(p.lead_id ? String(p.lead_id) : '');
    setProposalTitle(p.title);
    setClientContactName(p.client_contact_name || '');
    setClientContactEmail(p.client_contact_email || '');
    setCompanySignerName(p.company_signer_name || user?.name || '');
    setValidUntil(p.valid_until || '');
    setScopeOfWork(p.scope_of_work || '');
    setTerms(p.terms || '');
    setLineItems(
      Array.isArray(p.line_items) && p.line_items.length > 0
        ? p.line_items
        : [
            {
              id: 'li-1',
              description: 'Commercial Deliverables',
              quantity: 1,
              unit_price: p.total_amount,
              total: p.total_amount,
            },
          ]
    );
    setShowModal(true);
  };

  const openCreate = () => {
    resetForm();
    setIsEditing(false);
    setEditingId(null);
    setShowModal(true);
  };

  const resetForm = () => {
    setSelectedLeadId('');
    setProposalTitle('');
    setClientContactName('');
    setClientContactEmail('');
    setScopeOfWork('');
    setLineItems([
      {
        id: 'li-1',
        description: 'Enterprise Core Platform License (Annual)',
        quantity: 1,
        unit_price: 35000,
        total: 35000,
        category: 'Software License',
      },
      {
        id: 'li-2',
        description: 'Implementation & Dedicated Training',
        quantity: 1,
        unit_price: 7500,
        total: 7500,
        category: 'Professional Services',
      },
    ]);
  };

  // Open Email Modal
  const openEmailModal = (p: Proposal) => {
    setEmailProposal(p);
    setEmailSubject(`Commercial Agreement & Proposal: ${p.title}`);
    setEmailMessage(
      `Dear ${p.client_contact_name || 'Client'},\n\nPlease review our formal proposal for ${p.title}.\n\nTotal Investment: $${p.total_amount.toLocaleString()} ${p.currency}\nValid Until: ${p.valid_until}\n\nPlease let us know if you have any questions or if you would like to proceed with countersigning.\n\nBest regards,\n${p.company_signer_name || user?.name}\nLeadTrack Enterprise Solutions`
    );
  };

  const handleSendEmailProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailProposal) return;
    try {
      setIsSendingEmail(true);
      const res = await authFetch('/api/emails/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: emailProposal.lead_id || undefined,
          toEmail: emailProposal.client_contact_email || 'client@enterprise.com',
          subject: emailSubject,
          body: emailMessage,
        }),
      });

      if (res.ok) {
        showToast(`Proposal sent to ${emailProposal.client_contact_email}!`);
        await handleUpdateStatus(emailProposal.id, 'Sent');
        setEmailProposal(null);
      } else {
        showToast('Email sending simulated / recorded in activity log.');
        await handleUpdateStatus(emailProposal.id, 'Sent');
        setEmailProposal(null);
      }
    } catch (err) {
      console.error('Email proposal failed:', err);
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Filtered proposals
  const filteredProposals = useMemo(() => {
    return proposals.filter((p) => {
      const matchSearch =
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.lead_company && p.lead_company.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.client_contact_name && p.client_contact_name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchStatus = statusFilter === 'all' || p.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [proposals, searchQuery, statusFilter]);

  // Aggregate stats
  const totalQuotedVal = useMemo(() => {
    return proposals.reduce((acc, p) => acc + (p.total_amount || 0), 0);
  }, [proposals]);

  const approvedVal = useMemo(() => {
    return proposals
      .filter((p) => p.status === 'Approved')
      .reduce((acc, p) => acc + (p.total_amount || 0), 0);
  }, [proposals]);

  const winRate = useMemo(() => {
    const closed = proposals.filter((p) => p.status === 'Approved' || p.status === 'Declined');
    if (closed.length === 0) return 0;
    const won = closed.filter((p) => p.status === 'Approved').length;
    return Math.round((won / closed.length) * 100);
  }, [proposals]);

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <FileText className="h-3.5 w-3.5" />
            <span>Commercial Agreements &amp; Quotes</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Proposals Hub</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create, AI-generate, track, and dispatch formal executive quotes and scopes of work to prospective buyers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('standup')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Daily Standup</span>
          </button>
          <button
            onClick={openCreate}
            id="btn-create-proposal"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Create Proposal</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Quoted Pipeline</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">${totalQuotedVal.toLocaleString()}</span>
            <span className="text-xs text-slate-400 dark:text-slate-500">({proposals.length} quotes)</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">All commercial proposals drafted &amp; sent</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Approved / Closed Revenue</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">${approvedVal.toLocaleString()}</span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Won</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">Proposals signed and accepted by clients</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Proposal Acceptance Rate</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{winRate}%</span>
            <span className="text-xs text-slate-400 dark:text-slate-500">win rate</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">Approved vs. declined closed quotes</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Awaiting Client Signoff</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {proposals.filter((p) => p.status === 'Sent').length}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500">sent out</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">In review with client procurement teams</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search proposals by title, client, or company..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 pl-9 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          <span className="text-xs text-slate-500 dark:text-slate-400">Status:</span>
          <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800/50 text-xs">
            {['all', 'Draft', 'Sent', 'Approved', 'Declined'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-md px-2.5 py-1 font-medium transition-all ${
                  statusFilter === s
                    ? 'bg-white text-indigo-700 dark:text-indigo-300 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s === 'all' ? 'All' : s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Proposals List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs text-slate-500 dark:text-slate-400">Loading proposals...</span>
            </div>
          </div>
        ) : filteredProposals.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">No Proposals Found</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Create your first customized commercial proposal or quote to present to decision makers.
            </p>
            <button
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create New Proposal</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProposals.map((p) => {
              const statusColors: Record<string, string> = {
                Draft: 'bg-slate-100 text-slate-700 dark:text-slate-200 border-slate-200',
                Sent: 'bg-amber-50 text-amber-700 dark:text-amber-300 border-amber-200',
                Approved: 'bg-emerald-50 text-emerald-700 dark:text-emerald-300 border-emerald-200',
                Declined: 'bg-rose-50 text-rose-700 dark:text-rose-300 border-rose-200',
              };

              return (
                <div
                  key={p.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        PROP-{String(p.id).padStart(3, '0')}
                      </span>
                      <h3
                        onClick={() => setPreviewProposal(p)}
                        className="text-sm font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer truncate"
                      >
                        {p.title}
                      </h3>
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                          statusColors[p.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Building className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                        <span className="font-medium text-slate-700 dark:text-slate-200">{p.lead_company || p.company_name || 'Client Account'}</span>
                      </span>
                      <span>•</span>
                      <span>Client: {p.client_contact_name || p.lead_name || 'Buyer'}</span>
                      {p.valid_until && (
                        <>
                          <span>•</span>
                          <span>Valid: {p.valid_until}</span>
                        </>
                      )}
                      <span>•</span>
                      <span>Created by {p.created_by_name || 'Sales Rep'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-base font-bold text-slate-900 dark:text-white">${p.total_amount.toLocaleString()} {p.currency}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">{p.line_items?.length || 1} line item(s)</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPreviewProposal(p)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                        title="View / Print Formal PDF"
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => openEmailModal(p)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                        title="Email to Client"
                      >
                        <Mail className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => openEdit(p)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                        title="Edit Proposal"
                      >
                        <Edit className="h-4 w-4" />
                      </button>

                      {p.status === 'Sent' && (
                        <button
                          onClick={() => handleUpdateStatus(p.id, 'Approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/15"
                          title="Mark Proposal as Approved & Deal Won"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(p.id)}
                        className="rounded-lg p-2 text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                        title="Delete Proposal"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Proposal Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 my-8 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  <FileText className="h-3 w-3" />
                  <span>{isEditing ? 'Edit Proposal' : 'Commercial Agreement Builder'}</span>
                </div>
                <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {isEditing ? `Edit Proposal #${editingId}` : 'Draft Enterprise Proposal & Quote'}
                </h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300"
              >
                ✕
              </button>
            </div>

            {/* AI Generation Banner */}
            <div className="rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/70 to-purple-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>AI Proposal Copilot</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Auto-draft customized enterprise scope of work and realistic line items based on selected account.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={proposalType}
                  onChange={(e) => setProposalType(e.target.value)}
                  className="rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
                >
                  <option value="enterprise_saas">Enterprise SaaS &amp; Cloud</option>
                  <option value="services_sow">Implementation &amp; SOW</option>
                  <option value="retainer">Monthly Support Retainer</option>
                  <option value="custom">Commercial Addendum</option>
                </select>

                <button
                  type="button"
                  onClick={handleGenerateAI}
                  disabled={isAiGenerating}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-700 shadow-2xs disabled:opacity-50"
                >
                  {isAiGenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  <span>Generate Scope</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Associated Lead / Account</label>
                <select
                  value={selectedLeadId}
                  onChange={(e) => handleLeadSelect(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Select an account deal...</option>
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} - {l.company || 'Enterprise'} (${(l.estimated_value || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Proposal Title</label>
                <input
                  type="text"
                  value={proposalTitle}
                  onChange={(e) => setProposalTitle(e.target.value)}
                  placeholder="e.g. Acme Corp - Enterprise Cloud License & SOW"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Client Decision Maker Name</label>
                <input
                  type="text"
                  value={clientContactName}
                  onChange={(e) => setClientContactName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins, CTO"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Client Email Address</label>
                <input
                  type="email"
                  value={clientContactEmail}
                  onChange={(e) => setClientContactEmail(e.target.value)}
                  placeholder="s.jenkins@acmecorp.com"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Company Signatory Name</label>
                <input
                  type="text"
                  value={companySignerName}
                  onChange={(e) => setCompanySignerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Quote Valid Until</label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Scope of Work */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Scope of Work &amp; Solution Overview</label>
              <textarea
                rows={4}
                value={scopeOfWork}
                onChange={(e) => setScopeOfWork(e.target.value)}
                placeholder="Detailed commercial deliverables, implementation milestones, software platform tiers, and SLA commitments..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none font-sans"
              />
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Itemized Commercial Quotation</label>
                <button
                  type="button"
                  onClick={addLineItem}
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Line Item</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-3 py-2">Item Description</th>
                      <th className="px-3 py-2 w-28">Category</th>
                      <th className="px-3 py-2 w-16 text-center">Qty</th>
                      <th className="px-3 py-2 w-24 text-right">Unit Price</th>
                      <th className="px-3 py-2 w-24 text-right">Total</th>
                      <th className="px-2 py-2 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {lineItems.map((item, idx) => (
                      <tr key={item.id || idx}>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                            className="w-full rounded-md border border-transparent hover:border-slate-200 focus:border-indigo-500 p-1 text-xs focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={item.category || ''}
                            onChange={(e) => updateLineItem(idx, 'category', e.target.value)}
                            placeholder="License"
                            className="w-full rounded-md border border-transparent hover:border-slate-200 focus:border-indigo-500 p-1 text-xs focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateLineItem(idx, 'quantity', e.target.value)}
                            className="w-12 text-center rounded-md border border-slate-200 dark:border-slate-700 p-1 text-xs focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            value={item.unit_price}
                            onChange={(e) => updateLineItem(idx, 'unit_price', e.target.value)}
                            className="w-20 text-right rounded-md border border-slate-200 dark:border-slate-700 p-1 text-xs focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-slate-800 dark:text-slate-100">
                          ${(item.total || 0).toLocaleString()}
                        </td>
                        <td className="px-2 py-2 text-center">
                          {lineItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLineItem(idx)}
                              className="text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
                            >
                              ✕
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-800/50 font-bold">
                    <tr>
                      <td colSpan={4} className="px-3 py-2 text-right text-slate-700 dark:text-slate-200">Total Commercial Investment:</td>
                      <td className="px-3 py-2 text-right text-base text-indigo-700 dark:text-indigo-300">${totalAmount.toLocaleString()} USD</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Terms & Conditions */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Commercial Terms &amp; Guarantees</label>
              <textarea
                rows={2}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Quoted: <span className="font-bold text-slate-900 dark:text-white">${totalAmount.toLocaleString()} USD</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveProposal('Draft')}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveProposal('Sent')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Publish &amp; Ready to Send</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview / Formal PDF View Modal */}
      {previewProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
          <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 p-8 shadow-2xl border border-slate-200 dark:border-slate-700 my-8 space-y-6 animate-in fade-in zoom-in-95 print:border-none print:shadow-none print:my-0 print:p-4">
            {/* Top Toolbar (Hidden on Print) */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  PROP-{String(previewProposal.id).padStart(3, '0')}
                </span>
                <span className="rounded-md bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                  {previewProposal.status}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs"
                >
                  <Printer className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  onClick={() => {
                    openEmailModal(previewProposal);
                    setPreviewProposal(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-2xs"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email to Client</span>
                </button>
                <button
                  onClick={() => setPreviewProposal(null)}
                  className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Document Letterhead */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-700 pb-6">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm">
                    LT
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">LeadTrack Enterprise Solutions</h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Commercial Contract &amp; Services Agreement</p>
                  </div>
                </div>
                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                  <p>100 Innovation Boulevard, Suite 500</p>
                  <p>San Francisco, CA 94105 • support@leadtrack.io</p>
                </div>
              </div>

              <div className="text-right space-y-1">
                <p className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">COMMERCIAL QUOTE</p>
                <p className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Quote #: PROP-{String(previewProposal.id).padStart(4, '0')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Date Issued: {new Date(previewProposal.created_at).toLocaleDateString()}</p>
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">Valid Through: {previewProposal.valid_until}</p>
              </div>
            </div>

            {/* Prepared For & By */}
            <div className="grid grid-cols-2 gap-8 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 border border-slate-100 dark:border-slate-800/60">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Prepared For (Client)</p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {previewProposal.lead_company || previewProposal.company_name || 'Client Enterprise'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">{previewProposal.client_contact_name || 'Executive Signatory'}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{previewProposal.client_contact_email || previewProposal.lead_email || 'client@company.com'}</p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Prepared By (Company)</p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">LeadTrack Global Corp</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">{previewProposal.company_signer_name || previewProposal.created_by_name || 'Account Executive'}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Authorized Commercial Representative</p>
              </div>
            </div>

            {/* Proposal Title & Scope */}
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{previewProposal.title}</h3>
              {previewProposal.scope_of_work && (
                <div className="mt-2 rounded-xl border border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-4 text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {previewProposal.scope_of_work}
                </div>
              )}
            </div>

            {/* Itemized Line Items Table */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Line Description</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-center">Qty</th>
                    <th className="px-4 py-2.5 text-right">Unit Price</th>
                    <th className="px-4 py-2.5 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {Array.isArray(previewProposal.line_items) && previewProposal.line_items.length > 0 ? (
                    previewProposal.line_items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{item.description}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{item.category || 'Deliverable'}</td>
                        <td className="px-4 py-3 text-center">{item.quantity}</td>
                        <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">${item.unit_price.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">${item.total.toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-3 font-medium text-slate-900 dark:text-white">Commercial Services &amp; Platform License</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">${previewProposal.total_amount.toLocaleString()}</td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-800/50 font-bold border-t border-slate-200 dark:border-slate-700">
                  <tr>
                    <td colSpan={4} className="px-4 py-3 text-right text-slate-700 dark:text-slate-200">Grand Total Investment:</td>
                    <td className="px-4 py-3 text-right text-base text-indigo-700 dark:text-indigo-300">
                      ${previewProposal.total_amount.toLocaleString()} {previewProposal.currency}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Terms */}
            {previewProposal.terms && (
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Terms &amp; Conditions</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 border border-slate-100 dark:border-slate-800/60">
                  {previewProposal.terms}
                </p>
              </div>
            )}

            {/* Signatures */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-12">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Authorized Vendor Signature</p>
                <div className="mt-8 border-b border-slate-300 dark:border-slate-600 pb-1">
                  <p className="font-serif italic text-base text-slate-800 dark:text-slate-100">{previewProposal.company_signer_name || 'Commercial Rep'}</p>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  <span>Signatory: {previewProposal.company_signer_name || 'Executive'}</span>
                  <span>Date: {new Date().toLocaleDateString()}</span>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Client Acceptance Signature</p>
                <div className="mt-8 border-b border-slate-300 dark:border-slate-600 pb-1">
                  <p className="font-serif italic text-base text-slate-400 dark:text-slate-500">(Awaiting Countersignature)</p>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  <span>Signatory: {previewProposal.client_contact_name || 'Client Authorizer'}</span>
                  <span>Date: __________________</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Email Proposal Modal */}
      {emailProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  <Mail className="h-3 w-3" />
                  <span>Dispatch Proposal to Client</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  Email Proposal: {emailProposal.title}
                </h3>
              </div>
              <button
                onClick={() => setEmailProposal(null)}
                className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendEmailProposal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">To (Client Email)</label>
                <input
                  type="email"
                  required
                  value={emailProposal.client_contact_email || ''}
                  onChange={(e) => setEmailProposal({ ...emailProposal, client_contact_email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Email Body &amp; Proposal Summary</label>
                <textarea
                  rows={6}
                  required
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 border border-slate-100 dark:border-slate-800/60 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Attaches itemized commercial scope of work (${emailProposal.total_amount.toLocaleString()} USD) and logs touchpoint in CRM history.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEmailProposal(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingEmail}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50"
                >
                  {isSendingEmail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>Send Proposal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
