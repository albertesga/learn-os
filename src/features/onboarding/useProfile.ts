import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addDomainOption,
  createCustomDomain,
  getLearningProfile,
  saveLearningProfile,
  type LearningProfile,
  type SaveProfileInput,
} from '@/lib/ipc/profile';

export const PROFILE_KEY = ['learning-profile'] as const;

export function useLearningProfile() {
  return useQuery({ queryKey: PROFILE_KEY, queryFn: getLearningProfile });
}

export function useSaveProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveProfileInput) => saveLearningProfile(input),
    onSuccess: (res) => qc.setQueryData<LearningProfile>(PROFILE_KEY, res.profile),
  });
}

/** Catalog mutations refresh only the catalog, keeping the user's unsaved draft intact. */
export function useCatalogMutations() {
  const qc = useQueryClient();
  const refresh = async () => {
    const fresh = await getLearningProfile();
    qc.setQueryData<LearningProfile>(PROFILE_KEY, (old) => (old ? { ...old, catalog: fresh.catalog } : fresh));
    return fresh;
  };
  const createDomain = useMutation({
    mutationFn: async (name: string) => {
      const domain = await createCustomDomain(name);
      const fresh = await refresh();
      return { domain, config: fresh.data.domainConfigs.find((c) => c.domainId === domain.id) };
    },
  });
  const addOption = useMutation({
    mutationFn: async (v: { domainId: string; groupKey: string; label: string }) => {
      const option = await addDomainOption(v.domainId, v.groupKey, v.label);
      await refresh();
      return option;
    },
  });
  return { createDomain, addOption };
}
