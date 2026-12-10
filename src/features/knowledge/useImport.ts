import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelImport,
  checkDuplicates,
  commitImport,
  exportKnowledge,
  getImportRecord,
  listImports,
  pickImportFile,
  type Decision,
  type ImportFormat,
} from '@/lib/ipc/import';
import type { SearchQuery } from '@/lib/ipc/organization';
import { KNOWLEDGE_KEY } from './useKnowledge';

export const usePickImportFile = () => useMutation({ mutationFn: (format: ImportFormat) => pickImportFile(format) });

export const useCommitImport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { previewId: string; decisions: { index: number; decision: Decision }[] }) => commitImport(v.previewId, v.decisions),
    onSuccess: () => qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY }),
  });
};

export const useCancelImport = () => useMutation({ mutationFn: (previewId: string) => cancelImport(previewId) });

export const useExportKnowledge = () => useMutation({ mutationFn: (filters: SearchQuery | null) => exportKnowledge(filters) });

export const useImports = () => useQuery({ queryKey: [...KNOWLEDGE_KEY, 'imports'], queryFn: listImports });

export const useImportRecord = (id: number | null | undefined) =>
  useQuery({ queryKey: [...KNOWLEDGE_KEY, 'importRecord', id], queryFn: () => getImportRecord(id!), enabled: id != null });

export const useDuplicates = (title: string, domainId: string, cardTypeId: number, excludeId?: number | null) =>
  useQuery({
    queryKey: [...KNOWLEDGE_KEY, 'duplicates', title, domainId, cardTypeId, excludeId ?? null],
    queryFn: () => checkDuplicates(title, domainId, cardTypeId, excludeId),
    enabled: title.trim().length > 0 && cardTypeId > 0,
  });
