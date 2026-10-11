import React, { useState } from 'react';
import { Sparkles, Search, Send, Loader2, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AIQueryBarProps {
  onSelectLead?: (leadId: number) => void;
  onNavigate?: (view: string, leadId?: number) => void;
}

export const AIQueryBar: React.FC<AIQueryBarProps> = ({ onSelectLead, onNavigate }) => {
  const { authFetch } = useAuth();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const sampleQueries = [
    'Which deals are currently in negotiation and high value?',
    'What deals have high risk and need urgent follow-up?',
    'Show me the highest probability deals ready to close this month.',
  ];

  const handleSearch = async (queryText?: string) => {
    const textToQuery = queryText || query;
    if (!textToQuery.trim()) return;

    setLoading(true);
    setAnswer(null);
    setMatchedIds([]);
    setIsOpen(true);

    try {
      const res = await authFetch('/api/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: textToQuery }),
      });
      const data = await res.json();
      if (res.ok) {
        setAnswer(data.answer);
        setMatchedIds(data.matchedLeadIds || []);
      } else {
        setAnswer(data.error || 'Failed to process AI query');
      }
    } catch (err: any) {
      setAnswer(err.message || 'Error processing AI query');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="relative flex items-center">
        <div className="absolute left-3.5 flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
          <Sparkles className="h-4 w-4" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Ask AI anything about your pipeline, tasks, deals, or risk..."
          className="w-full rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/40 py-2.5 pl-10 pr-24 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <div className="absolute right-2 flex items-center gap-1.5">
          <button
            type="button"
            disabled={loading || !query.trim()}
            onClick={() => handleSearch()}
            className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-40"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Ask AI</span>
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-2.5 rounded-xl border border-indigo-100 bg-white dark:bg-slate-900 p-4 shadow-lg animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Intelligence Response</span>
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
            >
              Close
            </button>
          </div>

          {loading ? (
            <div className="flex items-center gap-2.5 py-4 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
              <span>Analyzing CRM database & synthesizing answer...</span>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed font-normal whitespace-pre-line">
                {answer}
              </p>

              {matchedIds.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Related Deals:</span>
                  {matchedIds.map((id) => (
                    <button
                      key={id}
                      onClick={() => {
                        if (onNavigate) {
                          onNavigate('lead-detail', id);
                        } else if (onSelectLead) {
                          onSelectLead(id);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/15 transition-colors"
                    >
                      <span>Deal #{id}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap gap-1.5">
            <span className="text-[11px] text-slate-400 dark:text-slate-500 self-center mr-1">Suggestions:</span>
            {sampleQueries.map((sq, i) => (
              <button
                key={i}
                onClick={() => {
                  setQuery(sq);
                  handleSearch(sq);
                }}
                className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300 rounded-md px-2 py-0.5 border border-slate-200 dark:border-slate-700"
              >
                {sq}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
