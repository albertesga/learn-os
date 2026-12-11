import { z } from 'zod';
import { call } from './core';
import { localOffsetMinutes } from './review';

export const calItemSchema = z.object({
  id: z.string(),
  source: z.enum(['planned', 'done', 'derived']),
  kind: z.string(),
  kindLabel: z.string(),
  domainId: z.string().nullable(),
  date: z.string(),
  minutes: z.number().int().nullable(),
  title: z.string(),
  count: z.number().int().nullable(),
  status: z.string(),
  entryId: z.number().int().nullable(),
  startTime: z.string().nullable(),
  launchable: z.boolean(),
  launchScreen: z.string().nullable(),
  linkedKind: z.string().nullable(),
  linkedId: z.number().int().nullable(),
  notDone: z.boolean(),
  notes: z.string(),
});
export type CalItem = z.infer<typeof calItemSchema>;

export const calendarSchema = z.object({
  from: z.string(),
  to: z.string(),
  today: z.string(),
  items: z.array(calItemSchema),
  days: z.array(
    z.object({
      date: z.string(),
      isStudyDay: z.boolean(),
      isRestDay: z.boolean(),
      restReason: z.string(),
      availableMinutes: z.number().int(),
    }),
  ),
  sessionMaxMinutes: z.number().int(),
});
export type Calendar = z.infer<typeof calendarSchema>;

export const entryKindSchema = z.object({
  key: z.string(),
  label: z.string(),
  launchScreen: z.string(),
  launchable: z.boolean(),
});
export type EntryKind = z.infer<typeof entryKindSchema>;

export interface EntryInput {
  kindKey: string;
  domainId: string | null;
  title: string;
  plannedOn: string;
  startTime?: string | null;
  plannedMinutes: number;
  linkedKind?: string | null;
  linkedId?: number | null;
  notes?: string;
}

export type EntryStatus = 'planned' | 'done' | 'skipped' | 'deferred' | 'discarded';

const eventsSchema = z.array(
  z.object({ id: z.number().int(), kind: z.string(), fromOn: z.string().nullable(), toOn: z.string().nullable(), note: z.string(), at: z.string() }),
);

const off = () => ({ utcOffsetMinutes: localOffsetMinutes() });

export const getCalendar = (from: string, to: string) => call('get_calendar', { from, to, ...off() }, calendarSchema);
export const listEntryKinds = () => call('list_entry_kinds', {}, z.array(entryKindSchema));
export const createCalendarEntry = (input: EntryInput) => call('create_calendar_entry', { input }, z.number().int());
export const updateCalendarEntry = (id: number, input: EntryInput) => call('update_calendar_entry', { id, input }, z.null());
export const setEntryStatus = (id: number, status: EntryStatus, note?: string) =>
  call('set_entry_status', { id, status, note: note ?? null }, z.null());
/** `toOn = null` moves the entry to the next study day with free time. */
export const moveCalendarEntry = (id: number, toOn: string | null) =>
  call('move_calendar_entry', { id, toOn, ...off() }, z.string());
export const getEntryEvents = (id: number) => call('get_entry_events', { id }, eventsSchema);
export const getSessionMaxMinutes = () => call('get_session_max_minutes', {}, z.number().int());
export const setSessionMaxMinutes = (minutes: number) => call('set_session_max_minutes', { minutes }, z.number().int());
export const addRestDay = (date: string, reason?: string) => call('add_rest_day', { date, reason: reason ?? null }, z.null());
export const removeRestDay = (date: string) => call('remove_rest_day', { date }, z.null());
