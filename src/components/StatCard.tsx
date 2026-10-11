import React from 'react';

/** Shared gradient tone map for professional stat cards (light + dark). */
export const toneStyles: Record<string, { card: string; icon: string }> = {
  indigo: {
    card: 'border-indigo-200/70 bg-gradient-to-br from-indigo-50 via-white to-indigo-100/60 dark:border-indigo-500/30 dark:from-indigo-950/60 dark:via-slate-900 dark:to-indigo-900/40',
    icon: 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/30',
  },
  emerald: {
    card: 'border-emerald-200/70 bg-gradient-to-br from-emerald-50 via-white to-teal-100/60 dark:border-emerald-500/30 dark:from-emerald-950/60 dark:via-slate-900 dark:to-teal-900/40',
    icon: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30',
  },
  amber: {
    card: 'border-amber-200/70 bg-gradient-to-br from-amber-50 via-white to-orange-100/60 dark:border-amber-500/30 dark:from-amber-950/60 dark:via-slate-900 dark:to-orange-900/40',
    icon: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/30',
  },
  rose: {
    card: 'border-rose-200/70 bg-gradient-to-br from-rose-50 via-white to-pink-100/60 dark:border-rose-500/30 dark:from-rose-950/60 dark:via-slate-900 dark:to-pink-900/40',
    icon: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/30',
  },
  sky: {
    card: 'border-sky-200/70 bg-gradient-to-br from-sky-50 via-white to-cyan-100/60 dark:border-sky-500/30 dark:from-sky-950/60 dark:via-slate-900 dark:to-cyan-900/40',
    icon: 'bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-md shadow-sky-500/30',
  },
  violet: {
    card: 'border-violet-200/70 bg-gradient-to-br from-violet-50 via-white to-purple-100/60 dark:border-violet-500/30 dark:from-violet-950/60 dark:via-slate-900 dark:to-purple-900/40',
    icon: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/30',
  },
  slate: {
    card: 'border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:border-slate-700 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-800/60',
    icon: 'bg-gradient-to-br from-slate-500 to-slate-700 text-white shadow-md shadow-slate-500/30',
  },
};

/** Professional gradient stat card used across all dashboards. */
export const StatCard: React.FC<{
  label: string;
  value: string | number;
  detail?: string;
  icon: React.ReactNode;
  tone?: keyof typeof toneStyles;
  onClick?: () => void;
}> = ({ label, value, detail, icon, tone = 'indigo', onClick }) => {
  const t = toneStyles[tone];
  const body = (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="mt-1 bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent dark:from-white dark:to-slate-300">
          {value}
        </p>
        {detail && (
          <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {detail}
          </p>
        )}
      </div>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl [&>svg]:h-5 [&>svg]:w-5 ${t.icon}`}
      >
        {icon}
      </div>
    </div>
  );
  const cls = `rounded-2xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg ${t.card}`;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${cls} text-left`}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
};

/** Card panel wrapper with dark-mode surface. */
export const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div
    className={`rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900 ${className}`}
  >
    {children}
  </div>
);
