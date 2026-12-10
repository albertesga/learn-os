import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  correctReview,
  getCardMemory,
  getPromptHistory,
  getReviewQueue,
  getReviewSettings,
  listConsolidationPolicies,
  postponeReviews,
  previewReviewIntervals,
  recordReview,
  setCardReviewDate,
  setCardReviewPriority,
  updateConsolidationPolicy,
  updateReviewSettings,
  type ConsolidationPolicy,
  type PostponeInput,
  type ReviewInput,
  type ReviewSettings,
  type RatingValue,
} from '@/lib/ipc/review';

import { KNOWLEDGE_KEY } from '@/features/knowledge/useKnowledge';

export const REVIEW_KEY = ['review'] as const;

export const useReviewQueue = (domainId?: string | null) =>
  useQuery({ queryKey: [...REVIEW_KEY, 'queue', domainId ?? null], queryFn: () => getReviewQueue(domainId), staleTime: 0 });

export const useIntervalPreview = (promptId: number | null, enabled: boolean) =>
  useQuery({
    queryKey: [...REVIEW_KEY, 'preview', promptId],
    queryFn: () => previewReviewIntervals(promptId as number),
    enabled: enabled && promptId !== null,
    staleTime: 0,
  });

function useReviewMutation<V, R>(fn: (v: V) => Promise<R>, extraKeys: readonly (readonly unknown[])[] = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: REVIEW_KEY });
      // Reviews write evidence and move the card's status/next review.
      void qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY });
      for (const k of extraKeys) void qc.invalidateQueries({ queryKey: k });
    },
  });
}

export const useRecordReview = () => useReviewMutation((input: ReviewInput) => recordReview(input));
export const useCorrectReview = () => useReviewMutation((v: { reviewId: number; rating: RatingValue }) => correctReview(v.reviewId, v.rating));
export const usePostpone = () => useReviewMutation((input: PostponeInput) => postponeReviews(input));
export const useSetReviewDate = () => useReviewMutation((v: { itemId: number; date: string }) => setCardReviewDate(v.itemId, v.date));
export const useSetPriority = () => useReviewMutation((v: { itemId: number; priority: 0 | 1 | 2 }) => setCardReviewPriority(v.itemId, v.priority));

export const useCardMemory = (itemId: number) =>
  useQuery({ queryKey: [...REVIEW_KEY, 'memory', itemId], queryFn: () => getCardMemory(itemId), staleTime: 0 });
export const usePromptHistory = (promptId: number | null) =>
  useQuery({ queryKey: [...REVIEW_KEY, 'history', promptId], queryFn: () => getPromptHistory(promptId as number), enabled: promptId !== null });

export const useReviewSettings = () => useQuery({ queryKey: [...REVIEW_KEY, 'settings'], queryFn: getReviewSettings });
export const useUpdateReviewSettings = () => useReviewMutation((s: ReviewSettings) => updateReviewSettings(s));
export const usePolicies = () => useQuery({ queryKey: [...REVIEW_KEY, 'policies'], queryFn: listConsolidationPolicies });
export const useUpdatePolicy = () => useReviewMutation((p: ConsolidationPolicy) => updateConsolidationPolicy(p));
