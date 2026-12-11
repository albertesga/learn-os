import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { fakePlan, fakeRecs } from '@/test/fakePlanning';
import { acceptPlanBlocks, getDailyPlan, getRecommendations, snoozeRecommendation } from './planning';

afterEach(() => clearMocks());

describe('planning IPC', () => {
  it('valida el plan y envía el desfase horario', async () => {
    let sent: Record<string, unknown> = {};
    mockIPC((_c, args) => {
      sent = args as Record<string, unknown>;
      return fakePlan();
    });
    const p = await getDailyPlan();
    expect(p.blocks).toHaveLength(2);
    expect(sent.date).toBeNull();
    expect(typeof sent.utcOffsetMinutes).toBe('number');
  });

  it('rechaza un plan con forma inesperada', async () => {
    mockIPC(() => ({ status: 'raro' }));
    await expect(getDailyPlan()).rejects.toMatchObject({ kind: 'internal' });
  });

  it('aceptar bloques envía fecha y bloques', async () => {
    let sent: Record<string, unknown> = {};
    mockIPC((_c, args) => {
      sent = args as Record<string, unknown>;
      return [4];
    });
    await acceptPlanBlocks('2026-12-10', [{ kindKey: 'focus', domainId: 'english', title: 'x', minutes: 20 }]);
    expect(sent).toMatchObject({ date: '2026-12-10', blocks: [{ kindKey: 'focus', minutes: 20 }] });
  });

  it('recomendaciones y posponer', async () => {
    mockIPC((cmd) => (cmd === 'get_recommendations' ? fakeRecs() : null));
    expect((await getRecommendations()).items[0]?.ruleKey).toBe('overdue_review');
    await expect(snoozeRecommendation({ ruleKey: 'a', subjectKind: 'b', subjectId: 'c', fingerprint: 'd', untilOn: '2026-12-17' })).resolves.toBeNull();
  });
});
