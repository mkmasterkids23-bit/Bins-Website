import React from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';

// --------------------------------------------------------------------------
// SHARED SURFACES — page chrome, buttons, badges
// --------------------------------------------------------------------------

export const Panel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <section
    className={`rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900 ${className}`}
  >
    {children}
  </section>
);

export const SectionTitle: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
}> = ({ title, subtitle, actions, icon }) => (
  <div className="flex flex-wrap items-start justify-between gap-3">
    <div className="flex items-start gap-2.5">
      {icon && (
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400 [&>svg]:h-3.5 [&>svg]:w-3.5">
          {icon}
        </span>
      )}
      <div>
        <h2 className="text-[13px] font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const AnalyticsPageHeader: React.FC<{
  eyebrow: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  onBack?: () => void;
}> = ({ eyebrow, title, subtitle, actions, onBack }) => (
  <Panel>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600 hover:text-indigo-800 dark:text-indigo-400"
          >
            ← Back
          </button>
        )}
        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-indigo-500 dark:text-indigo-400">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
          {title}
        </h1>
        <p className="mt-1 max-w-3xl text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  </Panel>
);

const BTN =
  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50';

export const GhostButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <button
    {...rest}
    className={`${BTN} border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 ${className}`}
  >
    {children}
  </button>
);

export const PrimaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <button
    {...rest}
    className={`${BTN} border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700 ${className}`}
  >
    {children}
  </button>
);

const TONE_RING: Record<string, string> = {
  positive:
    'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30',
  negative:
    'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30',
  warning:
    'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30',
  info: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/30',
  neutral:
    'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-500/30',
};

export const Badge: React.FC<{
  tone?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'neutral', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold ring-1 ring-inset ${
      TONE_RING[tone] || TONE_RING.neutral
    } ${className}`}
  >
    {children}
  </span>
);

/** Compact definition row used in detail profiles. */
export const DefinitionRow: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800">
    <dt className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</dt>
    <dd className="min-w-0 text-right text-[11.5px] font-bold text-slate-800 dark:text-slate-100">
      {children}
    </dd>
  </div>
);
