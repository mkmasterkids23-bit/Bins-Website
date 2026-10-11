import React from 'react';
import { Download, Maximize2, X } from 'lucide-react';
import type { TooltipContentProps } from 'recharts';
import { SEMANTIC, downloadCsv, formatNumber } from './design';
import { EmptyState, ChartSkeleton, ErrorState } from './states';

// --------------------------------------------------------------------------
// CHART PRIMITIVES — one visual language for every chart in the suite
// --------------------------------------------------------------------------

export const ChartTooltip: React.FC<TooltipContentProps<number, string>> = ({
  active,
  payload,
  label,
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white/95 px-2.5 py-2 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      {label !== undefined && label !== '' && (
        <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {String(label)}
        </p>
      )}
      <div className="space-y-0.5">
        {payload.map((entry) => (
          <div
            key={String(entry.name)}
            className="flex items-center gap-2 text-[11px] font-semibold"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-sm"
              style={{ background: entry.color || SEMANTIC.info }}
            />
            <span className="text-slate-600 dark:text-slate-300">{String(entry.name)}</span>
            <span className="ml-auto pl-3 text-slate-900 dark:text-white">
              {formatNumber(Number(entry.value))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};


// --------------------------------------------------------------------------
// CHART PANEL — title, purpose, states (loading / error / empty / data)
// --------------------------------------------------------------------------

export interface ExportSpec {
  filename: string;
  columns: string[];
  rows: Array<Array<unknown>>;
}

export const ChartPanel: React.FC<{
  title: string;
  subtitle?: string;
  height?: number;
  loading?: boolean;
  error?: string | null;
  empty?: string | null;
  legend?: React.ReactNode;
  exportSpec?: ExportSpec;
  onRetry?: () => void;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}> = ({
  title,
  subtitle,
  height = 260,
  loading,
  error,
  empty,
  legend,
  exportSpec,
  onRetry,
  footer,
  className = '',
  children,
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const frame = (expandedView: boolean) => (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[13px] font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {exportSpec && exportSpec.rows.length > 0 && (
            <button
              type="button"
              aria-label={`Export ${title} as CSV`}
              onClick={() => downloadCsv(exportSpec.filename, exportSpec.columns, exportSpec.rows)}
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            aria-label={expandedView ? `Collapse ${title}` : `Expand ${title}`}
            onClick={() => setExpanded((v) => !v)}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            {expandedView ? <X className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
      {legend && <div className="mt-2 flex flex-wrap gap-2">{legend}</div>}
      <div className="mt-2 min-w-0">
        {loading ? (
          <ChartSkeleton height={expandedView ? 420 : height} />
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : empty ? (
          <EmptyState title={`No ${title.toLowerCase()} data yet`} reason={empty} compact />
        ) : (
          children
        )}
      </div>
      {footer && !loading && !error && (
        <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">{footer}</div>
      )}
    </>
  );
  return (
    <>
      <section
        className={`rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900 ${className}`}
      >
        {frame(false)}
      </section>
      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} expanded view`}
          onClick={() => setExpanded(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ height: 420 }}>{frame(true)}</div>
          </div>
        </div>
      )}
    </>
  );
};

/** Small coloured legend chip rendered next to chart panels. */
export const LegendDot: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
    <span className="h-2 w-2 rounded-sm" style={{ background: color }} />
    {label}
  </span>
);
