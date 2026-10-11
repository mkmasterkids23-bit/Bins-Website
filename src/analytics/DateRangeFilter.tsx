import React, { useState } from 'react';
import { CalendarRange, ChevronDown, RotateCcw } from 'lucide-react';
import { RANGE_PRESETS, useAnalyticsRange } from './useAnalytics';

/**
 * Global date-range control. Changing it refetches every mounted analytics
 * panel through `useAnalyticsData` — no full page reload.
 */
export const DateRangeFilter: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { range, setPreset, setCustom } = useAnalyticsRange();
  const [open, setOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(range.preset === 'custom');
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);

  const activeLabel = RANGE_PRESETS.find((p) => p.id === range.preset)?.label || 'Last 30 days';

  const dateInput = (
    label: string,
    value: string,
    set: (v: string) => void,
    bound?: string,
    isMin = false
  ) => (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <input
        type="date"
        value={value}
        {...(isMin ? { min: bound } : { max: bound })}
        onChange={(event) => set(event.target.value)}
        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      />
    </label>
  );


  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Change analytics date range"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <CalendarRange className="h-3.5 w-3.5 text-indigo-500" />
        {activeLabel}
        <ChevronDown
          className={`h-3 w-3 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <>
          {/* Click-away layer */}
          <button
            type="button"
            aria-label="Close date range menu"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            className="absolute right-0 z-40 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="grid grid-cols-1 gap-0.5">
              {RANGE_PRESETS.filter((p) => p.id !== 'custom').map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={range.preset === preset.id}
                  onClick={() => {
                    setPreset(preset.id);
                    setShowCustom(false);
                    setOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-semibold transition-colors ${
                    range.preset === preset.id
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.label}
                  {range.preset === preset.id && (
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                  )}
                </button>
              ))}
            </div>

            <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowCustom((v) => !v);
                  setPreset('custom');
                }}
                className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-semibold transition-colors ${
                  range.preset === 'custom'
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Custom range
              </button>

              {showCustom && (
                <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/50">
                  {dateInput('From', from, setFrom, to)}
                  {dateInput('To', to, setTo, from, true)}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (from && to && from <= to) {
                          setCustom(from, to);
                          setOpen(false);
                        }
                      }}
                      className="flex-1 rounded-md bg-indigo-600 px-2 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-indigo-700"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      aria-label="Reset to last 30 days"
                      onClick={() => {
                        setShowCustom(false);
                        setPreset('last30');
                      }}
                      className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-slate-500 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-2 border-t border-slate-100 px-2 pt-2 text-[10px] font-medium text-slate-400 dark:border-slate-800 dark:text-slate-500">
              {range.from} → {range.to} · {range.days} days
            </p>
          </div>
        </>
      )}
    </div>
  );
};
