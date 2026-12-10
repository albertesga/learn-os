import type { LearningDomain, ProfileData } from '@/lib/ipc/profile';

export interface StepProps {
  data: ProfileData;
  catalog: LearningDomain[];
  onChange: (data: ProfileData) => void;
  errors: Record<string, string>;
}
