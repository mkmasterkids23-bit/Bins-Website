import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Avatar } from './KpiCard';
import type { TeamRow } from './types';
import { formatDate, formatNumber } from './design';

/**
 * Sidebar-style data chips for the "client sources" panel.
 * One semantic colour per source group so nothing implies good/bad.
 */
export const SourceList: React.FC<{
  sources: Array<{ source: string; count: number; sharePct: number }>;
}> = ({ sources }) => (
  <div className="flex flex-wrap gap-2">
    {sources.map((s) => (
      <span
        key={s.source}
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
      >
        {s.source}
        <span className="font-normal text-slate-400">
          {formatNumber(s.count)} ({s.sharePct}%)
        </span>
      </span>
    ))}
  </div>
);

/** Compact employee snapshot row — status, load and one-click drill-down. */
export const TeamSnapshot: React.FC<{
  rows: TeamRow[];
  onSelect: (id: number) => void;
}> = ({ rows, onSelect }) => (
  <div className="space-y-1">
    {rows.map((employee) => (
      <button
        key={employee.id}
        type="button"
        onClick={() => onSelect(employee.id)}
        className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
          employee.isActive
            ? 'bg-white shadow-sm hover:shadow'
            : 'bg-slate-50 dark:bg-slate-800/50'
        }`}
      >
        <Avatar name={employee.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
            {employee.name}
          </p>
          <p className="text-[10px] font-medium text-slate-400">{employee.role}</p>
        </div>
        <div className="flex items-center gap-2 text-right">
          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
            {formatNumber(employee.assignedClients)}
          </span>
          <span className="text-[9px] font-medium uppercase tracking-wider text-slate-400">
            cl
          </span>
          {employee.activeClients > 0 && (
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              {formatNumber(employee.activeClients)} active
            </span>
          )}
        </div>
        {employee.isActive ? (
          <span className="inline-flex h-2 w-2 shrink-0 items-center justify-center rounded-full bg-emerald-500">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
          </span>
        ) : (
          <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" />
        )}
      </button>
    ))}
    {rows.length === 0 && (
      <p className="py-4 text-center text-[11px] font-medium text-slate-400">
        No staff members to show.
      </p>
    )}
  </div>
);

/** Chronological activity line — every item stays under one line. */
export const RecentActivity: React.FC<{
  items: Array<Record<string, unknown>>;
  onOpenLead?: (id: number) => void;
}> = ({ items, onOpenLead }) => (
  <div className="space-y-0">
    {items.map((item, index) => {
      const at = String(item.created_at || item.at || '');
      const note = String(item.note || item.action || item.title || '');
      const leadId =
        item.lead_id ?? item.client_id ?? item.clientId ?? null;
      return (
        <div
          key={`${at}-${index}`}
          className="flex gap-2 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800"
        >
          <span className="flex-shrink-0 text-[12px] font-bold text-indigo-400">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold text-slate-800 dark:text-slate-100">
              {note}
            </p>
            <p className="text-[10px] font-medium text-slate-400">{formatDate(at)}</p>
          </div>
          {onOpenLead && leadId && (
            <button
              type="button"
              onClick={() => onOpenLead(Number(leadId))}
              className="text-slate-300 transition-colors hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded"
              aria-label={`Open lead ${leadId}`}
            >
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>
      );
    })}
    {items.length === 0 && (
      <p className="py-4 text-center text-[11px] font-medium text-slate-400">
        No recent activity recorded.
      </p>
    )}
  </div>
);
