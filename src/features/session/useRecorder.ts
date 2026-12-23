import { useCallback, useRef, useState } from 'react';
import type { Step } from '@/lib/ipc/lesson';
import { emptyAnswer, submitPracticeAttempt, type AttemptAnswer } from '@/lib/ipc/practice';
import { correctReview, recordReview, type RatingValue } from '@/lib/ipc/review';
import { logPromptPractice } from '@/lib/ipc/skills';

export interface Answer {
  ok: boolean;
  /** 1 Otra vez, 2 Difícil, 3 Bien. */
  rating: Exclude<RatingValue, 4>;
  text?: string;
  /** Cards of a matching board that were not right at the first try. */
  missed?: number[];
  /** What a practice attempt saves besides the outcome. */
  attempt?: Partial<AttemptAnswer>;
  /** Accepted by the check as a slight typo: the user can say that it was not that. */
  typo?: boolean;
  /** Verdict line, when it is not the usual one. */
  headline?: string;
}

interface Target {
  domainId: string;
  /** Guided session the answers belong to; none in a single exercise. */
  sessionId?: number;
}

/** What an answer became in the history. */
type Saved = { review: number } | { attempt: number } | null;
type Job = () => Promise<Saved>;

const OUTCOMES = { 1: 'fail', 2: 'partial', 3: 'success' } as const;

/**
 * Saves each answer as it is given, in the background: the next question never waits for the disk.
 * A failed write is kept and offered again; `settle` waits for the ones in progress.
 */
export function useRecorder({ domainId, sessionId }: Target) {
  const saved = useRef(new Map<string, Promise<Saved>>());
  const failed = useRef<{ key: string; job: Job }[]>([]);
  // Latest rating of each step: a retry after a correction saves the corrected one.
  const ratings = useRef(new Map<string, Answer['rating']>());
  const attempts = useRef(new Map<string, (repeats: number | null) => Promise<Saved>>());
  const [error, setError] = useState<string | null>(null);

  const run = useCallback((key: string, job: Job) => {
    const p = job().catch((e: unknown) => {
      failed.current.push({ key, job });
      setError(e instanceof Error ? e.message : 'No se pudo guardar la respuesta');
      return null;
    });
    saved.current.set(key, p);
  }, []);

  const save = useCallback(
    (step: Step, a: Answer, shownAt: Date) => {
      const seconds = Math.round((Date.now() - shownAt.getTime()) / 1000);
      ratings.current.set(step.id, a.rating);
      const review = (promptId: number, rating: () => RatingValue) => async () => {
        const link = sessionId === undefined ? {} : { origin: 'focus' as const, focusSessionId: sessionId };
        return { review: (await recordReview({ promptId, rating: rating(), shownAt: shownAt.toISOString(), answerText: a.text ?? '', ...link })).reviewId };
      };
      for (const p of step.pairs) {
        if (p.promptId !== null) run(`${step.id}:${p.itemId}`, review(p.promptId, () => (a.missed?.includes(p.itemId) ? 1 : 3)));
      }
      const r = step.record;
      if (r.kind === 'review') run(step.id, review(r.promptId, () => ratings.current.get(step.id) ?? a.rating));
      if (r.kind === 'practice') {
        const submit = async (repeats: number | null) => {
          const res = await submitPracticeAttempt({
            domainId,
            methodKey: r.methodKey,
            itemIds: r.itemIds,
            seed: 0,
            // Checked by the app: the verdict is the outcome. Rubrics, orders and self-assessments bring their own.
            answer: { ...emptyAnswer(), text: a.text ?? '', ...(a.attempt ?? { selfOutcome: OUTCOMES[ratings.current.get(step.id) ?? a.rating] }) },
            durationSeconds: seconds,
            repeatsAttemptId: repeats,
            ...(sessionId === undefined ? {} : { focusSessionId: sessionId, stagePosition: 0 }),
          });
          if (r.promptId !== null) await logPromptPractice(r.promptId, res.attempt.id);
          return { attempt: res.attempt.id };
        };
        attempts.current.set(step.id, submit);
        run(step.id, () => submit(null));
      }
    },
    [domainId, sessionId, run],
  );

  /** The user disagrees with the verdict: a new entry corrects the first one, which is never rewritten. */
  const correct = useCallback(
    (stepId: string, rating: Answer['rating']) => {
      const first = saved.current.get(stepId);
      if (!first) return;
      ratings.current.set(stepId, rating);
      run(stepId, async () => {
        const entry = await first;
        if (entry === null) return null; // Not saved yet: retrying it uses the new rating.
        if ('review' in entry) return { review: (await correctReview(entry.review, rating)).reviewId };
        return (await attempts.current.get(stepId)?.(entry.attempt)) ?? null;
      });
    },
    [run],
  );

  const retry = useCallback(() => {
    const jobs = failed.current;
    failed.current = [];
    setError(null);
    for (const j of jobs) run(j.key, j.job);
  }, [run]);

  const settle = useCallback(async () => {
    await Promise.all(saved.current.values());
  }, []);

  return { save, correct, retry, settle, error };
}
