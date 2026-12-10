import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createSkillPlan,
  getSkillPlanHistory,
  getSkillQueue,
  getSkillSettings,
  listPracticeSkills,
  listSkillPlans,
  logPromptPractice,
  setSkillPlanStatus,
  updateSkillPlan,
  updateSkillSettings,
  type PlanInput,
  type SkillSettings,
} from '@/lib/ipc/skills';

export const SKILLS_KEY = ['skills'] as const;

export const useSkillCatalog = () => useQuery({ queryKey: [...SKILLS_KEY, 'catalog'], queryFn: listPracticeSkills, staleTime: Infinity });
export const useSkillQueue = (domainId?: string | null) =>
  useQuery({ queryKey: [...SKILLS_KEY, 'queue', domainId ?? null], queryFn: () => getSkillQueue(domainId), staleTime: 0 });
export const useSkillPlans = (domainId?: string | null) =>
  useQuery({ queryKey: [...SKILLS_KEY, 'plans', domainId ?? null], queryFn: () => listSkillPlans(domainId), staleTime: 0 });
export const usePlanHistory = (planId: number | null) =>
  useQuery({ queryKey: [...SKILLS_KEY, 'history', planId], queryFn: () => getSkillPlanHistory(planId as number), enabled: planId !== null });
export const useSkillSettings = () => useQuery({ queryKey: [...SKILLS_KEY, 'settings'], queryFn: getSkillSettings });

function useSkillMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => void qc.invalidateQueries({ queryKey: SKILLS_KEY }) });
}

export const useCreatePlan = () => useSkillMutation((i: PlanInput) => createSkillPlan(i));
export const useUpdatePlan = () => useSkillMutation((v: { id: number; input: PlanInput }) => updateSkillPlan(v.id, v.input));
export const usePlanStatus = () => useSkillMutation((v: { id: number; status: 'active' | 'paused' }) => setSkillPlanStatus(v.id, v.status));
export const useLogPromptPractice = () => useSkillMutation((v: { promptId: number; attemptId: number }) => logPromptPractice(v.promptId, v.attemptId));
export const useUpdateSkillSettings = () => useSkillMutation((s: SkillSettings) => updateSkillSettings(s));
