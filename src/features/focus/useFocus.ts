import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  completeFocusSession,
  getFocusDailyPlan,
  getFocusSession,
  getFocusSetup,
  getOpenFocusSession,
  listFocusScopeItems,
  listFocusSessions,
  markFocusItem,
  previewFocusPlan,
  recordFocusEvent,
  saveFocusNotes,
  startFocusSession,
  type FocusSession,
  type FocusStartInput,
} from '@/lib/ipc/focus';

export const FOCUS_KEY = ['focus'] as const;

export const useFocusSetup = (domainId: string | null) =>
  useQuery({ queryKey: [...FOCUS_KEY, 'setup', domainId], queryFn: () => getFocusSetup(domainId!), enabled: domainId !== null });

export const useDailyPlan = () => useQuery({ queryKey: [...FOCUS_KEY, 'plan'], queryFn: getFocusDailyPlan });

export const useOpenSession = () => useQuery({ queryKey: [...FOCUS_KEY, 'open'], queryFn: getOpenFocusSession });

export const useFocusSession = (id: number) =>
  useQuery({ queryKey: [...FOCUS_KEY, 'session', id], queryFn: () => getFocusSession(id) });

export const useFocusHistory = (domainId?: string) =>
  useQuery({ queryKey: [...FOCUS_KEY, 'history', domainId ?? null], queryFn: () => listFocusSessions({ domainId, limit: 50 }) });

export const useScopeItems = (sessionId: number) =>
  useQuery({ queryKey: [...FOCUS_KEY, 'scope', sessionId], queryFn: () => listFocusScopeItems(sessionId) });

/** Validated plan (minutes per stage) for the start form; errors come from Rust. */
export const usePlanPreview = (input: FocusStartInput | null) =>
  useQuery({
    queryKey: [...FOCUS_KEY, 'preview', input],
    queryFn: () => previewFocusPlan(input!),
    enabled: input !== null,
    retry: false,
  });

function useSessionWrite<I>(fn: (input: I) => Promise<FocusSession>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (s) => {
      qc.setQueryData([...FOCUS_KEY, 'session', s.id], s);
      void qc.invalidateQueries({ queryKey: [...FOCUS_KEY, 'open'] });
      void qc.invalidateQueries({ queryKey: [...FOCUS_KEY, 'history'] });
      void qc.invalidateQueries({ queryKey: [...FOCUS_KEY, 'plan'] });
    },
  });
}

export const useStartSession = () => useSessionWrite(startFocusSession);
export const useFocusEvent = () => useSessionWrite(recordFocusEvent);
export const useCompleteSession = () => useSessionWrite(completeFocusSession);

export function useSaveNotes() {
  return useMutation({ mutationFn: saveFocusNotes });
}

export function useMarkItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: markFocusItem,
    onSuccess: (_r, input) => {
      void qc.invalidateQueries({ queryKey: [...FOCUS_KEY, 'scope', input.sessionId] });
      void qc.invalidateQueries({ queryKey: [...FOCUS_KEY, 'session', input.sessionId] });
    },
  });
}
