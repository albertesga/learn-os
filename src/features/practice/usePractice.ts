import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  generateExercise,
  getCapabilitySummary,
  listPortfolio,
  listPracticeAttempts,
  revealExerciseFeedback,
  submitPracticeAttempt,
  type AttemptInput,
  type GenerateInput,
  type RevealInput,
} from '@/lib/ipc/practice';

export function useExercise(input: GenerateInput, nonce: number) {
  return useQuery({
    queryKey: ['exercise', input, nonce],
    queryFn: () => generateExercise(input),
    staleTime: Infinity,
    gcTime: 0,
  });
}

export function useReveal() {
  return useMutation({ mutationFn: (input: RevealInput) => revealExerciseFeedback(input) });
}

export function useSubmitAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AttemptInput) => submitPracticeAttempt(input),
    onSuccess: (_r, input) => {
      void qc.invalidateQueries({ queryKey: ['capabilities', input.domainId] });
      void qc.invalidateQueries({ queryKey: ['portfolio', input.domainId] });
      void qc.invalidateQueries({ queryKey: ['attempts'] });
      void qc.invalidateQueries({ queryKey: ['knowledge'] });
      void qc.invalidateQueries({ queryKey: ['skills'] });
    },
  });
}

export function useAttempts(domainId: string, methodKey: string, enabled: boolean) {
  return useQuery({
    queryKey: ['attempts', domainId, methodKey],
    queryFn: () => listPracticeAttempts({ domainId, methodKey, limit: 20 }),
    enabled,
  });
}

export function useCapabilities(domainId: string) {
  return useQuery({ queryKey: ['capabilities', domainId], queryFn: () => getCapabilitySummary(domainId) });
}

export function usePortfolio(domainId: string, enabled: boolean) {
  return useQuery({ queryKey: ['portfolio', domainId], queryFn: () => listPortfolio(domainId), enabled });
}
