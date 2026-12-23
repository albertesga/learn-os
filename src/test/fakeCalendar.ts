import type { CalItem, Calendar } from '@/lib/ipc/calendar';

export const fakeItem = (over: Partial<CalItem> = {}): CalItem => ({
  id: 'e1',
  source: 'planned',
  kind: 'focus',
  kindLabel: 'Sesión de estudio',
  domainId: 'english',
  date: '2026-12-10',
  minutes: 30,
  title: 'Repaso de expresiones',
  count: null,
  status: 'planned',
  entryId: 1,
  startTime: null,
  launchable: true,
  launchScreen: 'focus',
  linkedKind: null,
  linkedId: null,
  notDone: false,
  notes: '',
  ...over,
});

export const fakeCalendar = (items: CalItem[] = [fakeItem()], over: Partial<Calendar> = {}): Calendar => ({
  from: '2026-12-07',
  to: '2026-12-13',
  today: '2026-12-10',
  items,
  days: ['07', '08', '09', '10', '11', '12', '13'].map((d, n) => ({
    date: `2026-12-${d}`,
    isStudyDay: n < 5,
    isRestDay: false,
    restReason: '',
    availableMinutes: n < 5 ? 60 : 0,
  })),
  sessionMaxMinutes: 45,
  ...over,
});
