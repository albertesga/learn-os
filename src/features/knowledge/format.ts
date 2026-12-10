/** Presentation helpers (no domain logic). */

export interface HistoricalDateValue {
  start: { year: number; month?: number; day?: number };
  end?: { year: number; month?: number; day?: number };
  precision: 'day' | 'month' | 'year' | 'decade' | 'century';
  certainty: 'certain' | 'approximate' | 'uncertain' | 'disputed';
  display?: string;
  notes?: string;
}

export const CERTAINTY_LABELS: Record<HistoricalDateValue['certainty'], string> = {
  certain: 'Segura',
  approximate: 'Aproximada',
  uncertain: 'Incierta',
  disputed: 'Disputada',
};

export const PRECISION_LABELS: Record<HistoricalDateValue['precision'], string> = {
  day: 'Día',
  month: 'Mes',
  year: 'Año',
  decade: 'Década',
  century: 'Siglo',
};

export const REGISTER_LABELS: Record<string, string> = {
  very_formal: 'Muy formal',
  formal: 'Formal',
  neutral: 'Neutro',
  informal: 'Informal',
  colloquial: 'Coloquial',
  vulgar: 'Vulgar',
};

const year = (y: number) => (y < 0 ? `${-y} a.C.` : String(y));

/** Mirrors the backend's default text so the user sees what will be shown. */
export function formatHistoricalDate(d: HistoricalDateValue): string {
  if (d.display?.trim()) return d.display.trim();
  const point = (p: HistoricalDateValue['start']) => {
    if (d.precision === 'day' && p.month && p.day) return `${p.day}/${p.month}/${year(p.year)}`;
    if ((d.precision === 'day' || d.precision === 'month') && p.month) return `${p.month}/${year(p.year)}`;
    if (d.precision === 'decade') return `década de ${year(p.year)}`;
    if (d.precision === 'century') return `siglo de ${year(p.year)}`;
    return year(p.year);
  };
  let s = point(d.start);
  if (d.end) s = `${s}–${point(d.end)}`;
  switch (d.certainty) {
    case 'approximate':
      return `c. ${s}`;
    case 'uncertain':
      return `${s} (incierta)`;
    case 'disputed':
      return `${s} (disputada)`;
    default:
      return s;
  }
}

/** Seconds → "m:ss" or "h:mm:ss". */
export function formatTimestamp(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** "12:30", "1:02:03" or "750" → seconds; null if not parseable. */
export function parseTimestamp(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(t)) return null;
  return t.split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
}

export const linesToList = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

export const formatDate = (iso: string) => iso.slice(0, 10);

export const todayIso = () => new Date().toISOString().slice(0, 10);
