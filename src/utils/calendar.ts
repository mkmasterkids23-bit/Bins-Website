/**
 * Client-side calendar helpers.
 *
 * The API speaks plain wall-clock strings (YYYY-MM-DD + HH:MM) and does all
 * reminder maths server-side. These helpers only format and navigate dates for
 * the calendar grid; they never recompute a reminder time.
 */

/** Local YYYY-MM-DD for today. */
export function todayIso(): string {
  const now = new Date();
  return toIsoDate(now);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses YYYY-MM-DD into a local Date (avoids the UTC shift of new Date(str)). */
export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const date = fromIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function addMonths(iso: string, months: number): string {
  const date = fromIsoDate(iso);
  const targetDay = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  // Clamp for shorter months (Jan 31 + 1 month => Feb 28, not Mar 3).
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(targetDay, lastDay));
  return toIsoDate(date);
}

/** "6:00 PM" from a 24h "18:00". */
export function formatTime(time: string | null | undefined): string {
  if (!time) return '';
  const [hh, mm] = time.split(':').map(Number);
  if (Number.isNaN(hh)) return time;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${String(mm || 0).padStart(2, '0')} ${suffix}`;
}

export function formatReminderOffsets(offsets?: number[]): string {
  const values = [...new Set(offsets || [])].sort((a, b) => b - a);
  if (values.length === 0) return 'No reminders';
  return values.map((minutes) => {
    if (minutes === 0) return 'At meeting time';
    if (minutes % 1440 === 0) {
      const days = minutes / 1440;
      return `${days} day${days === 1 ? '' : 's'} before`;
    }
    if (minutes % 60 === 0) {
      const hours = minutes / 60;
      return `${hours} hour${hours === 1 ? '' : 's'} before`;
    }
    return `${minutes} minutes before`;
  }).join(', ');
}

/** "Fri, Oct 2" from YYYY-MM-DD. */
export function formatDayLabel(iso: string): string {
  return fromIsoDate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** "Friday, October 2, 2026" from YYYY-MM-DD. */
export function formatLongDay(iso: string): string {
  return fromIsoDate(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/** "October 2026" from any YYYY-MM-DD inside that month. */
export function formatMonthLabel(iso: string): string {
  return fromIsoDate(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** True when the ISO date is before today (local). */
export function isPastDate(iso: string): boolean {
  return iso < todayIso();
}

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * The 6x7 grid of ISO dates covering a month, padded with the neighbouring
 * months so every month renders as a full calendar.
 */
export function monthGrid(anchorIso: string): string[] {
  const anchor = fromIsoDate(anchorIso);
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());

  const days: string[] = [];
  for (let i = 0; i < 42; i += 1) {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + i);
    days.push(toIsoDate(day));
  }
  return days;
}

/** Monday-first week containing the given ISO date. */
export function weekOf(anchorIso: string): string[] {
  const anchor = fromIsoDate(anchorIso);
  const monday = new Date(anchor);
  const offset = (anchor.getDay() + 6) % 7;
  monday.setDate(anchor.getDate() - offset);

  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return toIsoDate(day);
  });
}

/** Monday-first weekday labels, aligned with weekOf(). */
export const WEEK_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Groups meetings by their ISO date for fast calendar rendering. */
export function groupByDate<T extends { meeting_date: string }>(items: T[]): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    (acc[item.meeting_date] ||= []).push(item);
    return acc;
  }, {});
}
