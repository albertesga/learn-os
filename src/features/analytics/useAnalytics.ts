import { useQuery } from '@tanstack/react-query';
import { getCrossDomain, getDashboard, getDomainAnalytics, type Period } from '@/lib/ipc/analytics';

export const ANALYTICS_KEY = ['analytics'] as const;

export const useDashboard = () => useQuery({ queryKey: [...ANALYTICS_KEY, 'dashboard'], queryFn: getDashboard, staleTime: 0 });
export const useDomainAnalytics = (domainId: string, period: Period) =>
  useQuery({ queryKey: [...ANALYTICS_KEY, 'domain', domainId, period], queryFn: () => getDomainAnalytics(domainId, period), staleTime: 0 });
export const useCrossDomain = (period: Period) =>
  useQuery({ queryKey: [...ANALYTICS_KEY, 'cross', period], queryFn: () => getCrossDomain(period), staleTime: 0 });
