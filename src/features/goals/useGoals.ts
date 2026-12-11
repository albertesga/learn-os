import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addGoalCheck,
  getGoalHistory,
  listGoals,
  listGoalTemplates,
  saveGoal,
  setGoalStatus,
  setMilestoneDone,
  voidGoalCheck,
  type GoalInput,
  type GoalStatus,
} from '@/lib/ipc/goals';

export const GOALS_KEY = ['goals'] as const;

export const useGoals = (domainId?: string | null) =>
  useQuery({ queryKey: [...GOALS_KEY, 'list', domainId ?? null], queryFn: () => listGoals(domainId), staleTime: 0 });
export const useGoalTemplates = (domainId?: string | null) =>
  useQuery({ queryKey: [...GOALS_KEY, 'templates', domainId ?? null], queryFn: () => listGoalTemplates(domainId), staleTime: Infinity });
export const useGoalHistory = (goalId: number | null) =>
  useQuery({ queryKey: [...GOALS_KEY, 'history', goalId], queryFn: () => getGoalHistory(goalId as number), enabled: goalId !== null });

function useGoalMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => void qc.invalidateQueries({ queryKey: GOALS_KEY }) });
}

export const useSaveGoal = () => useGoalMutation((v: { id: number | null; input: GoalInput }) => saveGoal(v.id, v.input));
export const useGoalStatus = () => useGoalMutation((v: { id: number; status: GoalStatus }) => setGoalStatus(v.id, v.status));
export const useMilestoneDone = () => useGoalMutation((v: { id: number; done: boolean }) => setMilestoneDone(v.id, v.done));
export const useAddCheck = () => useGoalMutation((v: { goalId: number; note: string; rubricRatio?: number | null }) => addGoalCheck(v.goalId, v.note, v.rubricRatio));
export const useVoidCheck = () => useGoalMutation((id: number) => voidGoalCheck(id));
