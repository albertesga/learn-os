import { useQuery } from '@tanstack/react-query';
import { getMethodologyRegistry } from '@/lib/ipc/methodology';

export function useRegistry(domainId: string | null) {
  return useQuery({
    queryKey: ['methodology-registry', domainId],
    queryFn: () => getMethodologyRegistry(domainId!),
    enabled: domainId !== null,
    staleTime: Infinity,
  });
}
