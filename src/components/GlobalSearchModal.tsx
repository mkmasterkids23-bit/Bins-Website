import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Building, User, Kanban, CheckSquare, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string, id?: number) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose, onNavigate }) => {
  const { authFetch } = useAuth();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    leads: any[];
    companies: any[];
    contacts: any[];
    tasks: any[];
  }>({ leads: [], companies: [], contacts: [], tasks: [] });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults({ leads: [], companies: [], contacts: [], tasks: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ leads: [], companies: [], contacts: [], tasks: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await authFetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } catch (err) {
        console.error('Failed to execute search:', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, authFetch]);

  if (!isOpen) return null;

  const totalResults =
    results.leads.length + results.companies.length + results.contacts.length + results.tasks.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/60 backdrop-blur-xs p-4 pt-16 sm:pt-24">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center border-b border-slate-200 px-4 py-3 bg-white">
          <Search className="h-5 w-5 text-slate-400 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search deals, contacts, companies, tasks... (Press ESC to exit)"
            className="w-full text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-indigo-600 mr-2" />}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Results Container */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!query.trim() && (
            <div className="py-8 text-center text-xs text-slate-400">
              Type keywords above to search across companies, contacts, leads, and active tasks.
            </div>
          )}

          {query.trim() && !loading && totalResults === 0 && (
            <div className="py-8 text-center text-xs text-slate-400">
              No matching records found for "{query}".
            </div>
          )}

          {/* Deals / Leads */}
          {results.leads.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Kanban className="h-3.5 w-3.5 text-indigo-500" />
                <span>Deals & Leads ({results.leads.length})</span>
              </div>
              <div className="mt-1 space-y-1">
                {results.leads.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => {
                      onNavigate('lead-detail', l.id);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">{l.name}</span>
                        {l.company && <span className="text-xs text-slate-500">· {l.company}</span>}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>{l.email}</span>
                        <span>·</span>
                        <span className="font-medium text-emerald-600">
                          ${(l.estimated_value || 0).toLocaleString()}
                        </span>
                        <span>·</span>
                        <span>{l.status}</span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Companies */}
          {results.companies.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <Building className="h-3.5 w-3.5 text-blue-500" />
                <span>Companies ({results.companies.length})</span>
              </div>
              <div className="mt-1 space-y-1">
                {results.companies.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      onNavigate('companies');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <span className="text-sm font-semibold text-slate-800">{c.name}</span>
                      <div className="text-xs text-slate-400">
                        {c.industry || 'Technology'} · {c.domain || 'N/A'} · {c.size || 'Enterprise'}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contacts */}
          {results.contacts.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <User className="h-3.5 w-3.5 text-purple-500" />
                <span>Contacts ({results.contacts.length})</span>
              </div>
              <div className="mt-1 space-y-1">
                {results.contacts.map((ct) => (
                  <button
                    key={ct.id}
                    onClick={() => {
                      onNavigate('contacts');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">{ct.name}</span>
                        {ct.role_title && <span className="text-xs text-slate-500">({ct.role_title})</span>}
                      </div>
                      <div className="text-xs text-slate-400">
                        {ct.company_name || 'Independent'} · {ct.email} · {ct.phone || 'No phone'}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tasks */}
          {results.tasks.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <CheckSquare className="h-3.5 w-3.5 text-amber-500" />
                <span>Tasks ({results.tasks.length})</span>
              </div>
              <div className="mt-1 space-y-1">
                {results.tasks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      onNavigate('tasks');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <span className="text-sm font-semibold text-slate-800">{t.title}</span>
                      <div className="text-xs text-slate-400">
                        Due: {t.due_date} · Status: {t.status} · Priority: {t.priority}
                        {t.lead_name && ` · Deal: ${t.lead_name}`}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span>Press</span>
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-2xs">ESC</kbd>
            <span>to close</span>
          </div>
          <span>LeadTrack Universal Search</span>
        </div>
      </div>
    </div>
  );
};
