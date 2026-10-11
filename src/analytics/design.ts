// --------------------------------------------------------------------------
// ANALYTICS DESIGN SYSTEM
// --------------------------------------------------------------------------
// Semantic colours only. Every chart, badge and trend arrow reads its colour
// from here so "good / warn / bad" means the same thing everywhere.

export const SEMANTIC = {
  positive: '#10b981',
  negative: '#f43f5e',
  warning: '#f59e0b',
  info: '#6366f1',
  neutral: '#64748b',
} as const;

/** Fixed categorical palette — never used to imply good/bad. */
export const SERIES = ['#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#a855f7', '#64748b'] as const;

export const TONE_TEXT: Record<string, string> = {
  positive: 'text-emerald-600 dark:text-emerald-400',
  negative: 'text-rose-600 dark:text-rose-400',
  warning: 'text-amber-600 dark:text-amber-400',
  info: 'text-indigo-600 dark:text-indigo-400',
  neutral: 'text-slate-500 dark:text-slate-400',
};

export const TONE_BADGE: Record<string, string> = {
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

/** CRM lead statuses → the app's own vocabulary, in pipeline order. */
export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Demo Scheduled',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
] as const;

export const LEAD_STATUS_TONE: Record<string, string> = {
  New: 'info',
  Contacted: 'info',
  'Demo Scheduled': 'warning',
  Negotiation: 'warning',
  'Closed Won': 'positive',
  'Closed Lost': 'negative',
};

// --------------------------------------------------------------------------
// FORMATTING
// --------------------------------------------------------------------------

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('en-US').format(Number(value));
}

export function formatCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value));
}

export function formatPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `${Number(value).toFixed(digits)}%`;
}

/** Hours → a compact, human duration ("45m", "2.5h", "3d 4h"). */
export function formatHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || Number.isNaN(Number(hours))) return '—';
  const h = Number(hours);
  if (h < 1) return `${Math.round(h * 60)}m`;
  if (h < 48) return `${Math.round(h * 10) / 10}h`;
  return `${Math.floor(h / 24)}d ${Math.round(h % 24)}h`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

/** CSV export — used by every "Export CSV" action across the analytics suite. */
export function downloadCsv(
  filename: string,
  columns: string[],
  rows: Array<Array<unknown>>
): void {
  const escape = (cell: unknown) => {
    const text = cell === null || cell === undefined ? '' : String(cell);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [columns.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
