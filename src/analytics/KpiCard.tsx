import React, { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import type { Kpi, KpiTone } from './types';
import { SEMANTIC, TONE_BADGE, formatNumber, formatPct } from './design';

// --------------------------------------------------------------------------
// KPI CARD — value first, context second, trend only when it is meaningful
// --------------------------------------------------------------------------

const TONE_ICON_BG: Record<string, string> = {
  positive: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  negative: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
  warning: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  info: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  neutral: 'bg-slate-100 text-slate-500 dark:bg-slate-500/10 dark:text-slate-400',
};

/** Tiny inline trend line; only rendered when the API supplied a series. */
const Sparkline: React.FC<{ series: Array<{ label: string; value: number }>; color: string }> = ({
  series,
  color,
}) => {
  const gradientId = `spark-${color.replace('#', '')}`;
  return (
    <div className="h-8 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.75}
            fill={`url(#${gradientId})`}
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};


export const KpiCard: React.FC<{
  kpi: Kpi;
  onClick?: () => void;
  icon?: React.ReactNode;
  format?: (value: number | null) => string;
}> = ({ kpi, onClick, icon, format }) => {
  const [showInfo, setShowInfo] = useState(false);
  const tone = (kpi.tone || 'neutral') as KpiTone;
  const accent = SEMANTIC[tone] || SEMANTIC.neutral;
  const delta = kpi.deltaPct;
  const hasSeries = (kpi.series?.length || 0) > 1;
  const isPercentMetric = /rate|pct|growth|share/i.test(kpi.key);
  const isHoursMetric = /resolution/i.test(kpi.key);

  const display =
    format && kpi.value !== null
      ? format(kpi.value)
      : isPercentMetric
        ? formatPct(kpi.value)
        : isHoursMetric
          ? `${formatNumber(kpi.value)} h`
          : formatNumber(kpi.value);

  const body = (
    <>
      <span
        className="absolute inset-x-0 top-0 h-0.5 rounded-t-2xl"
        style={{ background: accent }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
          {kpi.label}
        </p>
        <button
          type="button"
          aria-label={`What does ${kpi.label} mean?`}
          onClick={(event) => {
            event.stopPropagation();
            setShowInfo((v) => !v);
          }}
          className="rounded p-0.5 text-slate-300 transition-colors hover:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:text-slate-600 dark:hover:text-slate-300"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-1.5 flex items-end gap-2">
        <span className="text-[26px] font-extrabold leading-none tracking-tight text-slate-900 dark:text-white">
          {display}
        </span>
        {icon && (
          <span
            className={`mb-0.5 flex h-7 w-7 items-center justify-center rounded-lg [&>svg]:h-3.5 [&>svg]:w-3.5 ${TONE_ICON_BG[tone]}`}
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex min-h-[18px] flex-wrap items-center gap-x-2 gap-y-1">
        {delta !== null && delta !== undefined ? (
          <span
            className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold ring-1 ring-inset ${
              delta > 0 ? TONE_BADGE.positive : delta < 0 ? TONE_BADGE.negative : TONE_BADGE.neutral
            }`}
          >
            {delta > 0 ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : delta < 0 ? (
              <ArrowDownRight className="h-3 w-3" />
            ) : (
              <Minus className="h-3 w-3" />
            )}
            {`${delta > 0 ? '+' : ''}${delta}%`}
          </span>
        ) : null}
        {kpi.previous !== null && delta !== null && delta !== undefined ? (
          <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            vs {formatNumber(kpi.previous)} previous period
          </span>
        ) : (
          <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            {kpi.kind === 'flow' ? 'counted in period' : 'current state'}
          </span>
        )}
      </div>

      {hasSeries && (
        <div className="mt-2 -mb-1">
          <Sparkline series={kpi.series as never} color={accent} />
        </div>
      )}

      {showInfo && (
        <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] font-medium leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {kpi.description}
        </p>
      )}
    </>
  );

  const cls =
    'group relative flex w-full flex-col rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700/70 dark:bg-slate-900 dark:hover:border-slate-600';

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
};

export const KpiGrid: React.FC<{
  kpis: Kpi[];
  onDrill?: (kpi: Kpi) => void;
  format?: (value: number | null) => string;
  className?: string;
}> = ({ kpis, onDrill, format, className = '' }) => (
  <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 ${className}`}>
    {kpis.map((kpi) => (
      <KpiCard
        key={kpi.key}
        kpi={kpi}
        format={format}
        onClick={onDrill ? () => onDrill(kpi) : undefined}
      />
    ))}
  </div>
);

export const Avatar: React.FC<{ name: string; className?: string }> = ({ name, className = '' }) => (
  <span
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white ${className}`}
    aria-hidden="true"
  >
    {name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('')}
  </span>
);
