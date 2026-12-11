import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addMilestone, generateReport, getReport, listReports, listTimeline } from '@/lib/ipc/reports';

export const REPORTS_KEY = ['reports'] as const;

export const useReportList = () => useQuery({ queryKey: [...REPORTS_KEY, 'list'], queryFn: listReports, staleTime: 0 });
export const useReport = (id: number | null) =>
  useQuery({ queryKey: [...REPORTS_KEY, 'one', id], queryFn: () => getReport(id as number), enabled: id !== null });
export const useTimeline = () => useQuery({ queryKey: [...REPORTS_KEY, 'timeline'], queryFn: () => listTimeline(), staleTime: 0 });

export function useGenerateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { kind: 'monthly' | 'yearly'; year: number; month?: number | null }) => generateReport(v.kind, v.year, v.month),
    onSuccess: () => qc.invalidateQueries({ queryKey: REPORTS_KEY }),
  });
}

export function useAddMilestone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addMilestone,
    onSuccess: () => qc.invalidateQueries({ queryKey: REPORTS_KEY }),
  });
}
