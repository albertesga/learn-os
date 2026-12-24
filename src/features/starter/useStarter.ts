import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Decision } from '@/lib/ipc/import';
import {
  cancelStarterImport,
  commitStarterImport,
  getModuleCards,
  getStarterPath,
  previewStarterImport,
  type StarterSelection,
} from '@/lib/ipc/starterPack';
import { addAllPathModules } from '@/lib/ipc/lesson';
import { KNOWLEDGE_KEY } from '@/features/knowledge/useKnowledge';

export const STARTER_KEY = ['starter'] as const;

export const useStarterPath = () => useQuery({ queryKey: [...STARTER_KEY, 'path'], queryFn: getStarterPath });

export const useModuleCards = (domainId: string, moduleKey: string | null) =>
  useQuery({
    queryKey: [...STARTER_KEY, 'cards', domainId, moduleKey],
    queryFn: () => getModuleCards(domainId, moduleKey!),
    enabled: moduleKey != null,
  });

export const usePreviewStarter = () => useMutation({ mutationFn: (s: StarterSelection) => previewStarterImport(s) });

export const useCommitStarter = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { previewId: string; decisions: { index: number; decision: Decision }[] }) => commitStarterImport(v.previewId, v.decisions),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: STARTER_KEY });
      void qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY });
      void qc.invalidateQueries();
    },
  });
};

/** Adds every topic that is not in the library yet. */
export const useFillLibrary = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: addAllPathModules, onSuccess: () => void qc.invalidateQueries() });
};

export const useCancelStarter = () => useMutation({ mutationFn: (previewId: string) => cancelStarterImport(previewId) });
