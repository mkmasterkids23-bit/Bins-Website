import React from 'react';
import { RefreshCw, TriangleAlert, Inbox } from 'lucide-react';
import { GhostButton } from './Surfaces';

// --------------------------------------------------------------------------
// ANALYTICS STATES — loading, empty and error
//
// A broken or half-drawn chart is never acceptable: every panel resolves to
// exactly one of these three states, and an error inside one panel never
// unmounts the rest of the page.
// --------------------------------------------------------------------------

export const SkeletonBlock: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className = '',
  style,
}) => <div style={style} className={`animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-700/50 ${className}`} />;


/** Chart-shaped placeholder so the layout never jumps while data loads. */
export const ChartSkeleton: React.FC<{ height?: number }> = ({ height = 240 }) => (
  <div className="w-full animate-pulse space-y-3 pt-2" style={{ height }} aria-hidden="true">
    <div className="flex h-full items-end gap-2">
      {Array.from({ length: 9 }).map((_, i) => (
        <SkeletonBlock
          key={i}
          className="flex-1"
          style={{ height: `${35 + ((i * 37) % 55)}%` }}
        />
      ))}
    </div>
    <SkeletonBlock className="h-2 w-full" />
  </div>
);

export const SkeletonCard: React.FC = () => (
  <div
    className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-700/70 dark:bg-slate-900"
    aria-hidden="true"
  >
    <SkeletonBlock className="h-2.5 w-20" />
    <SkeletonBlock className="mt-3 h-6 w-16" />
    <SkeletonBlock className="mt-2.5 h-2.5 w-24" />
  </div>
);

export const SkeletonCards: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 8, cols = 6 }) => (
  <div className="animate-pulse space-y-2" aria-hidden="true">
    <div className="flex gap-2">
      {Array.from({ length: cols }).map((_, i) => (
        <SkeletonBlock key={i} className="h-2.5 flex-1" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, r) => (
      <div key={r} className="flex gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonBlock key={i} className="h-3 flex-1" />
        ))}
      </div>
    ))}
  </div>
);

/** Shown when a metric is genuinely computable but has no rows to describe. */
export const EmptyState: React.FC<{
  title: string;
  reason: string;
  requirement?: string;
  compact?: boolean;
}> = ({ title, reason, requirement, compact = false }) => (
  <div
    className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center dark:border-slate-700 dark:bg-slate-800/30 ${
      compact ? 'px-3 py-5' : 'px-6 py-10'
    }`}
  >
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-500 dark:ring-slate-700">
      <Inbox className="h-4 w-4" />
    </span>
    <p className="mt-2.5 text-[12px] font-bold text-slate-700 dark:text-slate-200">{title}</p>
    <p className="mt-1 max-w-sm text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
      {reason}
    </p>
    {requirement && (
      <p className="mt-1.5 max-w-sm text-[10.5px] font-medium leading-relaxed text-slate-400 dark:text-slate-500">
        {requirement}
      </p>
    )}
  </div>
);

/** Shown when one analytics request fails — the rest of the page stays usable. */
export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="flex flex-col items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-500/30 dark:bg-rose-500/10"
  >
    <div className="flex items-center gap-2">
      <TriangleAlert className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
      <p className="text-[12px] font-bold text-rose-800 dark:text-rose-200">
        This section could not be loaded
      </p>
    </div>
    <p className="text-[11px] font-medium leading-relaxed text-rose-700 dark:text-rose-300">
      {message}
    </p>
    {onRetry && (
      <GhostButton onClick={onRetry} className="border-rose-200 text-rose-700 dark:border-rose-500/40 dark:text-rose-300">
        <RefreshCw className="h-3 w-3" />
        Retry
      </GhostButton>
    )}
  </div>
);
