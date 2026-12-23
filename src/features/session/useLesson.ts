import { useMutation, useQuery } from '@tanstack/react-query';
import { composeRound, getToday, listExerciseFormats, startLesson, type Format } from '@/lib/ipc/lesson';

export const TODAY_KEY = ['today'] as const;
export const useToday = () => useQuery({ queryKey: TODAY_KEY, queryFn: getToday, staleTime: 0 });
export const useStartLesson = () => useMutation({ mutationFn: startLesson });
export const useExerciseFormats = () => useQuery({ queryKey: ['exercise-formats'], queryFn: listExerciseFormats, staleTime: 0 });
export const useComposeRound = () => useMutation({ mutationFn: (v: { format: Format; domainId: string }) => composeRound(v.format, v.domainId) });
