import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptPlanBlocks,
  dismissRecommendation,
  getDailyPlan,
  getLightPlan,
  getRecommendations,
  snoozeRecommendation,
  type AcceptBlock,
  type FeedbackInput,
} from '@/lib/ipc/planning';
import { PLANNER_KEY } from './usePlanner';

export const useDailyPlan = (light: boolean) =>
  useQuery({ queryKey: [...PLANNER_KEY, 'plan', light], queryFn: () => (light ? getLightPlan() : getDailyPlan()), staleTime: 0 });

export const useRecommendations = (showAll: boolean) =>
  useQuery({ queryKey: [...PLANNER_KEY, 'recommendations', showAll], queryFn: () => getRecommendations(showAll), staleTime: 0 });

export const useAcceptBlocks = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { date: string; blocks: AcceptBlock[] }) => acceptPlanBlocks(v.date, v.blocks),
    onSuccess: () => void qc.invalidateQueries({ queryKey: PLANNER_KEY }),
  });
};

export const useDismiss = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: FeedbackInput) => dismissRecommendation(i), onSuccess: () => void qc.invalidateQueries({ queryKey: [...PLANNER_KEY, 'recommendations'] }) });
};

export const useSnooze = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: FeedbackInput) => snoozeRecommendation(i), onSuccess: () => void qc.invalidateQueries({ queryKey: [...PLANNER_KEY, 'recommendations'] }) });
};
