import React, { useState, useEffect } from 'react';
import {
  Building,
  Plus,
  Search,
  ExternalLink,
  Users,
  DollarSign,
  TrendingUp,
  X,
  Loader2,
  Briefcase,
  ChevronRight,
  Globe,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Company } from '../types';

interface CompaniesPageProps {
  onNavigate: (view: string, id?: number) => void;
}

export const CompaniesPage: React.FC<CompaniesPageProps> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  const [companyDetails, setCompanyDetails] = useState<any | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [industry, setIndustry] = useState('Technology');
  const [size, setSize] = useState('11-50 employees');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const url = search ? `/api/companies?search=${encodeURIComponent(search)}` : '/api/companies';
      const res = await authFetch(url);
      if (res.ok) {
        const data = await res.json();
        setCompanies(data.companies || []);
      }
    } catch (err) {
      console.error('Failed to load companies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, [search]);

  const loadCompanyDetails = async (id: number) => {
    setSelectedCompanyId(id);
    setDetailsLoading(true);
    try {
      const res = await authFetch(`/api/companies/${id}`);
      if (res.ok) {
        const data = await res.json();
        setCompanyDetails(data);
      }
    } catch (err) {
      console.error('Failed to load company details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Company name is required');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await authFetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, domain, industry, size }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create company');
      setIsAddModalOpen(false);
      setName('');
      setDomain('');
      fetchCompanies();
    } catch (err: any) {
      setFormError(err.message || 'Error creating company');
    } finally {
      setSubmitting(false);
    }
  };

  const totalPipeline = companies.reduce((acc, c) => acc + (c.total_pipeline_value || 0), 0);
  const totalContacts = companies.reduce((acc, c) => acc + (c.contacts_count || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header and Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Companies & Accounts</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Account hierarchies, firmographics, linked contacts, and collective pipeline values
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors self-start"
        >
          <Plus className="h-4 w-4" />
          <span>Add Company</span>
        </button>
      </div>

      {/* Aggregate metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Total Companies</span>
            <Building className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{companies.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Associated Contacts</span>
            <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{totalContacts}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Collective Pipeline</span>
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">${totalPipeline.toLocaleString()}</p>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter companies by name, domain, industry..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 pl-10 pr-4 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {/* Main Grid & Details layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Companies Table / Cards */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <div className="flex py-12 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
            </div>
          ) : companies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No companies found matching your search.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {companies.map((c) => {
                  const isSelected = selectedCompanyId === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => loadCompanyDetails(c.id)}
                      className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${
                        isSelected ? 'bg-indigo-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                          {c.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white text-sm">{c.name}</span>
                            {c.domain && (
                              <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
                                <Globe className="h-3 w-3" />
                                {c.domain}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>{c.industry || 'General Industry'}</span>
                            <span>•</span>
                            <span>{c.size || 'Enterprise'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-6 text-right">
                        <div>
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {c.deals_count || 0} Deals · {c.contacts_count || 0} Contacts
                          </div>
                          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                            ${(c.total_pipeline_value || 0).toLocaleString()}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Col: Company Preview & Associated Deals Drawer */}
        <div className="space-y-4">
          {detailsLoading ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400 mx-auto mb-2" />
              <p className="text-xs text-slate-500 dark:text-slate-400">Loading company details...</p>
            </div>
          ) : companyDetails ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xs space-y-5 animate-in fade-in duration-150">
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">{companyDetails.company.name}</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{companyDetails.company.domain || 'No website domain listed'}</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedCompanyId(null);
                    setCompanyDetails(null);
                  }}
                  className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Linked Contacts */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-2">
                  Key Contacts ({companyDetails.contacts?.length || 0})
                </span>
                {(!companyDetails.contacts || companyDetails.contacts.length === 0) ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic">No contacts added yet.</p>
                ) : (
                  <div className="space-y-2">
                    {companyDetails.contacts.map((ct: any) => (
                      <div key={ct.id} className="rounded-xl border border-slate-100 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-800/50 p-2.5 text-xs">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{ct.name}</div>
                        <div className="text-slate-500 dark:text-slate-400">{ct.role_title || 'Stakeholder'} · {ct.email}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Deals in Pipeline */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-2">
                  Pipeline Deals ({companyDetails.deals?.length || 0})
                </span>
                {(!companyDetails.deals || companyDetails.deals.length === 0) ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic">No deals linked to this account.</p>
                ) : (
                  <div className="space-y-2">
                    {companyDetails.deals.map((dl: any) => (
                      <div
                        key={dl.id}
                        onClick={() => onNavigate('lead-detail', dl.id)}
                        className="group flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:bg-indigo-50/30 cursor-pointer transition-colors"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                            {dl.name}
                          </div>
                          <div className="text-slate-400 dark:text-slate-500">{dl.status} · Rep: {dl.assigned_to_name || 'Unassigned'}</div>
                        </div>
                        <div className="font-bold text-emerald-600 dark:text-emerald-400">
                          ${(dl.estimated_value || 0).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-400 dark:text-slate-500">
              Select any company from the list to view its stakeholders, hierarchy, and associated pipeline deals.
            </div>
          )}
        </div>
      </div>

      {/* Add Company Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-100 dark:border-slate-800/60">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Add New Organization</h2>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300 border border-red-100">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateCompany} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Company Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Acme Health Corp"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Website Domain</label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="e.g. acmehealth.com"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Industry</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Technology">Technology</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Financial Services">Financial Services</option>
                    <option value="Retail & E-commerce">Retail & E-commerce</option>
                    <option value="Manufacturing">Manufacturing</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Company Size</label>
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="1-10 employees">1-10 employees</option>
                    <option value="11-50 employees">11-50 employees</option>
                    <option value="51-200 employees">51-200 employees</option>
                    <option value="201-1000 employees">201-1000 employees</option>
                    <option value="1000+ employees">1000+ Enterprise</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
