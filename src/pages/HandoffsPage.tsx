import React, { useState, useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  Calendar,
  Building,
  User,
  DollarSign,
  FileText,
  ListChecks,
  ShieldCheck,
  Clock,
  Copy,
  Check,
  ChevronRight,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { scopeMatches, subscribeDataChanged } from '../utils/liveSync';
import { WonHandoffPacket } from '../types';

interface HandoffsPageProps {
  onNavigate: (view: string, id?: number) => void;
}

export const HandoffsPage: React.FC<HandoffsPageProps> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const [handoffs, setHandoffs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedHandoff, setSelectedHandoff] = useState<any | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchHandoffs = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/handoffs');
      if (res.ok) {
        const data = await res.json();
        setHandoffs(data.handoffs || []);
        if (data.handoffs && data.handoffs.length > 0) {
          setSelectedHandoff(data.handoffs[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load won handoffs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHandoffs();
  }, []);

  useEffect(
    () =>
      subscribeDataChanged((scope) => {
        if (scopeMatches(scope, ['leads', 'staff'])) fetchHandoffs();
      }),
    [authFetch]
  );

  const copyDossierToClipboard = () => {
    if (!selectedHandoff || !selectedHandoff.handoffPacket) return;
    const packet = selectedHandoff.handoffPacket as WonHandoffPacket;
    const text = `
=== CUSTOMER SUCCESS ONBOARDING DOSSIER ===
Account: ${packet.companyName} (${packet.clientName})
Contract Value: $${packet.contractValue.toLocaleString()}
Sales Rep: ${packet.salesRep}
Closed Date: ${packet.closedDate}

[CORE PROBLEM STATEMENT]
${packet.problemStatement}

[PROMISED DELIVERABLES]
${packet.promisedDeliverables.map((d) => `• ${d}`).join('\n')}

[FIRST 30-DAYS CHECKLIST]
${packet.first30DaysChecklist.map((c) => `[ ] ${c}`).join('\n')}

[TECHNICAL & SECURITY REQUIREMENTS]
${packet.technicalRequirements.map((r) => `• ${r}`).join('\n')}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalWonRevenue = handoffs.reduce((sum, h) => sum + (h.estimated_value || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Customer Success Handoff Hub</h1>
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
              Won Deals
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Automated Customer Success Onboarding Dossiers with deliverables, milestones, and technical requirements
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-2 text-right">
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">
            Total Won Revenue
          </span>
          <span className="text-lg font-bold text-emerald-900">
            ${totalWonRevenue.toLocaleString()}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex py-16 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        </div>
      ) : handoffs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
          <Award className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700 dark:text-slate-200">No Closed Won deals yet</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            When deals in the pipeline are marked as "Closed Won", their customer success handoff dossier will automatically generate here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Won Deals List (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block px-1">
              Active Handover Queue ({handoffs.length})
            </span>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs divide-y divide-slate-100 dark:divide-slate-800">
              {handoffs.map((h) => {
                const isSelected = selectedHandoff?.id === h.id;
                return (
                  <div
                    key={h.id}
                    onClick={() => setSelectedHandoff(h)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected ? 'bg-emerald-50/60 border-l-4 border-l-emerald-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold text-sm text-slate-900 dark:text-white">{h.company || h.name}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{h.name} · Rep: {h.assigned_to_name || 'N/A'}</p>
                      </div>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        ${(h.estimated_value || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                      <span>Closed: {new Date(h.updated_at).toLocaleDateString()}</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        {h.handoffPacket ? 'Dossier Ready' : 'Processing'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Full Handoff Dossier (8 cols) */}
          <div className="lg:col-span-8">
            {selectedHandoff ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xs space-y-6">
                {/* Dossier Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/60 gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {selectedHandoff.company || selectedHandoff.name}
                      </h2>
                      <span className="rounded-md bg-emerald-100 dark:bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                        Closed Won
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Lead Contact: {selectedHandoff.name} ({selectedHandoff.email}) · Originating Rep: {selectedHandoff.assigned_to_name || 'Unassigned'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={copyDossierToClipboard}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy Dossier'}</span>
                    </button>
                    <button
                      onClick={() => onNavigate('lead-detail', selectedHandoff.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/15 transition-colors"
                    >
                      <span>Open Deal</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {selectedHandoff.handoffPacket ? (
                  <div className="space-y-6">
                    {/* Problem Statement */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                        Core Problem Statement & Client Objectives
                      </h3>
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3.5 text-sm text-slate-800 dark:text-slate-100 border border-slate-100 dark:border-slate-800/60 leading-relaxed">
                        {selectedHandoff.handoffPacket.problemStatement}
                      </div>
                    </div>

                    {/* Promised Deliverables & Milestones */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-4 shadow-2xs">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2.5 flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Promised Deliverables</span>
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                          {selectedHandoff.handoffPacket.promisedDeliverables?.map((d: string, i: number) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-indigo-600 dark:text-indigo-400 font-bold">•</span>
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl border border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-4 shadow-2xs">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2.5 flex items-center gap-1.5">
                          <Clock className="h-4 w-4" />
                          <span>Target Rollout Milestones</span>
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                          {selectedHandoff.handoffPacket.timelineMilestones?.map((m: string, i: number) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">•</span>
                              <span>{m}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* First 30 Days Action Checklist */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 flex items-center gap-1.5">
                        <ListChecks className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                        <span>CS First 30-Days Action Checklist</span>
                      </h3>
                      <div className="rounded-xl border border-purple-100 bg-purple-50/30 p-4 space-y-2">
                        {selectedHandoff.handoffPacket.first30DaysChecklist?.map((item: string, i: number) => (
                          <div key={i} className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-100">
                            <input
                              type="checkbox"
                              id={`cs-chk-${i}`}
                              className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-purple-600 dark:text-purple-400 focus:ring-purple-500"
                            />
                            <label htmlFor={`cs-chk-${i}`} className="cursor-pointer">
                              {item}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Technical & Security Requirements */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <span>Technical & Compliance Requirements</span>
                      </h3>
                      <div className="rounded-xl border border-slate-100 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-800/50 p-4">
                        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                          {selectedHandoff.handoffPacket.technicalRequirements?.map((r: string, i: number) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-amber-600 dark:text-amber-400 font-bold">•</span>
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                    Generating initial handoff packet from sales meeting notes...
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-400 dark:text-slate-500">
                Select a won deal to review the customer success dossier.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
