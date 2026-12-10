import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeQueue } from '@/test/fakeReview';
import { getReviewQueue, localOffsetMinutes, recordReview } from './review';

afterEach(() => clearMocks());

describe('review IPC', () => {
  it('valida la cola y envía la zona horaria local', async () => {
    const calls: Record<string, unknown>[] = [];
    mockIPC((_c, args) => {
      calls.push(args as Record<string, unknown>);
      return fakeQueue();
    });
    const q = await getReviewQueue('english');
    expect(q.items).toHaveLength(1);
    expect(calls[0]).toMatchObject({ domainId: 'english', utcOffsetMinutes: localOffsetMinutes() });
  });

  it('rechaza una cola con un motivo de aplazamiento desconocido', async () => {
    mockIPC(() => fakeQueue({ deferredCounts: [{ reason: 'otro' as never, label: 'x', count: 1 }] }));
    await expect(getReviewQueue()).rejects.toMatchObject({ kind: 'internal' });
  });

  it('envía la valoración con origen por defecto', async () => {
    let sent: unknown;
    mockIPC((_c, args) => {
      sent = args;
      return { reviewId: 1, rating: 3, outcome: 'success', phase: 'review', nextDueAt: '2026-12-12T00:00:00.000Z', intervalDays: 2, intervalLabel: '2 d' };
    });
    const r = await recordReview({ promptId: 5, rating: 3 });
    expect(r.intervalLabel).toBe('2 d');
    expect(sent).toMatchObject({ input: { promptId: 5, rating: 3 } });
  });
});
