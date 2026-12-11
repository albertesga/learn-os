export type CalView = 'day' | 'week' | 'month';

const pad = (n: number) => String(n).padStart(2, '0');
export const toDateString = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
};
export const addDays = (s: string, n: number) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateString(d);
};

/** Monday of the week containing `s`. */
export const weekStart = (s: string) => {
  const d = parseDate(s);
  return addDays(s, -((d.getDay() + 6) % 7));
};

/** Visible range of a view (the month view includes the leading/trailing days of its weeks). */
export function rangeOf(view: CalView, anchor: string): { from: string; to: string } {
  if (view === 'day') return { from: anchor, to: anchor };
  if (view === 'week') {
    const from = weekStart(anchor);
    return { from, to: addDays(from, 6) };
  }
  const d = parseDate(anchor);
  const first = toDateString(new Date(d.getFullYear(), d.getMonth(), 1, 12));
  const last = toDateString(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12));
  return { from: weekStart(first), to: addDays(weekStart(last), 6) };
}

export function shift(view: CalView, anchor: string, dir: 1 | -1): string {
  if (view === 'day') return addDays(anchor, dir);
  if (view === 'week') return addDays(anchor, 7 * dir);
  const d = parseDate(anchor);
  return toDateString(new Date(d.getFullYear(), d.getMonth() + dir, 1, 12));
}

export const eachDay = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};

export const DAY_NAMES = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
export const longDate = (s: string) =>
  parseDate(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
export const monthTitle = (s: string) => parseDate(s).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
