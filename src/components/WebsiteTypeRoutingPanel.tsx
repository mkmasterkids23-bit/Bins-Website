import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, RefreshCw, Route, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { broadcastDataChanged } from '../utils/liveSync';
import { WebsiteTypeAssignment, WebsiteTypeRouting } from '../types';

/**
 * Website Type → Staff Routing matrix (shared by the standalone Rules menu).
 * Admin is always merged in as a required member of every type so routing
 * can never drop admin coverage.
 */
export const WebsiteTypeRoutingPanel: React.FC = () => {
  const { authFetch } = useAuth();
  const [routingTypes, setRoutingTypes] = useState<WebsiteTypeAssignment[]>([]);
  const [routingEmployees, setRoutingEmployees] = useState<
    Array<{ id: number; name: string; email: string }>
  >([]);
  const [routingDraft, setRoutingDraft] = useState<Record<number, number[]>>({});
  const [routingLoading, setRoutingLoading] = useState(true);
  const [routingSaving, setRoutingSaving] = useState(false);
  const [routingError, setRoutingError] = useState<string | null>(null);
  const [routingAdminIds, setRoutingAdminIds] = useState<number[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const applyRouting = (data: WebsiteTypeRouting) => {
    const types = data.types || [];
    const directoryAdmins = (data.admins || []).filter((id) => Number.isInteger(id));
    const fallbackAdmin = directoryAdmins[0];
    const healed = types.map((t) => {
      const ids = [...(t.employee_ids || [])];
      if (!ids.some((id) => directoryAdmins.includes(id)) && fallbackAdmin !== undefined) {
        if (!ids.includes(fallbackAdmin)) ids.push(fallbackAdmin);
      }
      return { ...t, employee_ids: ids.sort((a, b) => a - b) };
    });
    setRoutingAdminIds(directoryAdmins);
    setRoutingTypes(healed);
    setRoutingEmployees(data.employees || []);
    setRoutingDraft(
      Object.fromEntries(healed.map((t) => [t.id, [...(t.employee_ids || [])]])) as Record<number, number[]>
    );
  };

  const fetchRouting = async () => {
    try {
      setRoutingLoading(true);
      const res = await authFetch('/api/admin/website-type-assignments');
      if (res.ok) {
        applyRouting((await res.json()) as WebsiteTypeRouting);
        setRoutingError(null);
      } else setRoutingError('Failed to load website type routing rules.');
    } catch {
      setRoutingError('Network error while loading routing rules.');
    } finally {
      setRoutingLoading(false);
    }
  };

  useEffect(() => {
    void fetchRouting();
  }, []);

  const toggleRouting = (checklistId: number, userId: number) => {
    if (routingAdminIds.includes(userId)) return;
    setRoutingDraft((prev) => {
      const current = prev[checklistId] || [];
      return {
        ...prev,
        [checklistId]: current.includes(userId)
          ? current.filter((id) => id !== userId)
          : [...current, userId],
      };
    });
  };

  const routingDirty = routingTypes.some((t) => {
    const saved = [...(t.employee_ids || [])].sort((a, b) => a - b).join(',');
    const draft = [...(routingDraft[t.id] || [])].sort((a, b) => a - b).join(',');
    return saved !== draft;
  });

  const saveRouting = async () => {
    try {
      setRoutingSaving(true);
      setRoutingError(null);
      const safeDraft: Record<number, number[]> = {};
      for (const t of routingTypes) {
        const ids = [...(routingDraft[t.id] || [])];
        if (!ids.some((id) => routingAdminIds.includes(id)) && routingAdminIds[0] !== undefined) {
          if (!ids.includes(routingAdminIds[0])) ids.push(routingAdminIds[0]);
        }
        safeDraft[t.id] = ids.sort((a, b) => a - b);
      }
      const res = await authFetch('/api/admin/website-type-assignments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignments: routingTypes.map((t) => ({ checklist_id: t.id, user_ids: safeDraft[t.id] || [] })),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        applyRouting(data as WebsiteTypeRouting);
        setToast('Website type routing updated');
        setTimeout(() => setToast(null), 3000);
        broadcastDataChanged('staff');
      } else setRoutingError(data.error || 'Failed to save routing rules.');
    } catch {
      setRoutingError('Network error. Please try again.');
    } finally {
      setRoutingSaving(false);
    }
  };
  return (
    <div id="routing-rules-panel" className="scroll-mt-6 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs">
      {toast && (
        <div className="border-b border-emerald-100 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{toast}</div>
      )}
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Route className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Website Type → Staff Routing
            <span className="rounded bg-amber-100 dark:bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200">Admin locked in</span>
          </h2>
          <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Decide which live staff members build each website type. The admin is required on
            every type and cannot be unticked. New hires appear automatically.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={fetchRouting} disabled={routingLoading || routingSaving} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${routingLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={saveRouting} disabled={!routingDirty || routingSaving} id="save-routing-btn" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-45">
            <Save className="h-3.5 w-3.5" />
            <span>{routingSaving ? 'Saving…' : 'Save routing'}</span>
          </button>
        </div>
      </div>
      {routingError && (
        <div className="flex items-center gap-2 border-b border-rose-100 bg-rose-50 dark:bg-rose-500/10 px-4 py-2 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>{routingError}</span>
        </div>
      )}
      {routingLoading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : routingEmployees.length === 0 ? (
        <div className="px-4 py-10 text-center text-xs text-slate-400 dark:text-slate-500">No employees yet. Create an employee account first.</div>
      ) : routingTypes.length === 0 ? (
        <div className="px-4 py-10 text-center text-xs text-slate-400 dark:text-slate-500">No website types configured.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300" id="routing-matrix-table">
            <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4">Website Type</th>
                {routingEmployees.map((emp) => {
                  const req = routingAdminIds.includes(emp.id);
                  return (
                    <th key={emp.id} className="px-3 py-3 text-center" title={emp.email}>
                      <span className="block">{emp.name}</span>
                      <span className={`mt-0.5 inline-block rounded px-1 py-px text-[9px] font-bold uppercase ${req ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>
                        {req ? 'Admin · required' : 'Employee'}
                      </span>
                    </th>
                  );
                })}
                <th className="px-4 py-3 text-right">Assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {routingTypes.map((type) => {
                const picked = routingDraft[type.id] || [];
                return (
                  <tr key={type.id} className={type.enabled ? 'hover:bg-slate-50/70' : 'bg-slate-50/60'}>
                    <td className="py-3 px-4"><span className="font-semibold text-slate-900 dark:text-white">{type.label}</span></td>
                    {routingEmployees.map((emp) => {
                      const on = picked.includes(emp.id);
                      const locked = routingAdminIds.includes(emp.id);
                      return (
                        <td key={emp.id} className="px-3 py-3 text-center">
                          <button type="button" aria-pressed={on} disabled={locked} onClick={() => toggleRouting(type.id, emp.id)} className={`inline-flex h-6 w-6 items-center justify-center rounded-md border ${on ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white dark:bg-slate-900 text-transparent hover:border-indigo-400'} ${locked ? 'cursor-not-allowed' : ''}`}>
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-right text-[11px] font-semibold text-slate-500 dark:text-slate-400">{picked.length} staff</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
