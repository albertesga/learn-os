import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addRestDay,
  createCalendarEntry,
  getCalendar,
  getEntryEvents,
  getSessionMaxMinutes,
  listEntryKinds,
  moveCalendarEntry,
  removeRestDay,
  setEntryStatus,
  setSessionMaxMinutes,
  updateCalendarEntry,
  type EntryInput,
  type EntryStatus,
} from '@/lib/ipc/calendar';

export const PLANNER_KEY = ['planner'] as const;

export const useCalendar = (from: string, to: string) =>
  useQuery({ queryKey: [...PLANNER_KEY, 'calendar', from, to], queryFn: () => getCalendar(from, to), staleTime: 0 });
export const useEntryKinds = () => useQuery({ queryKey: [...PLANNER_KEY, 'kinds'], queryFn: listEntryKinds, staleTime: Infinity });
export const useSessionMax = () => useQuery({ queryKey: [...PLANNER_KEY, 'session-max'], queryFn: getSessionMaxMinutes });
export const useEntryEvents = (id: number | null) =>
  useQuery({ queryKey: [...PLANNER_KEY, 'events', id], queryFn: () => getEntryEvents(id as number), enabled: id !== null });

function usePlannerMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => void qc.invalidateQueries({ queryKey: PLANNER_KEY }) });
}

export const useCreateEntry = () => usePlannerMutation((i: EntryInput) => createCalendarEntry(i));
export const useUpdateEntry = () => usePlannerMutation((v: { id: number; input: EntryInput }) => updateCalendarEntry(v.id, v.input));
export const useEntryStatus = () => usePlannerMutation((v: { id: number; status: EntryStatus }) => setEntryStatus(v.id, v.status));
export const useMoveEntry = () => usePlannerMutation((v: { id: number; toOn: string | null }) => moveCalendarEntry(v.id, v.toOn));
export const useSetSessionMax = () => usePlannerMutation((m: number) => setSessionMaxMinutes(m));
export const useAddRestDay = () => usePlannerMutation((v: { date: string; reason?: string }) => addRestDay(v.date, v.reason));
export const useRemoveRestDay = () => usePlannerMutation((d: string) => removeRestDay(d));
