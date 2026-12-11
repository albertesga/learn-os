import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeGoal } from '@/test/fakeGoals';
import { listGoals, saveGoal } from './goals';

afterEach(() => clearMocks());

describe('goals IPC', () => {
  it('valida las metas recibidas', async () => {
    mockIPC(() => [fakeGoal()]);
    const [g] = await listGoals();
    expect(g?.progress.current).toBe(37);
  });

  it('acepta el ritmo necesario y rechaza un estado desconocido', async () => {
    mockIPC(() => [fakeGoal({ deadline: { state: 'pace', perWeek: 17.5, daysLeft: 28 } })]);
    expect((await listGoals())[0]?.deadline).toMatchObject({ state: 'pace' });
    mockIPC(() => [fakeGoal({ status: 'borrada' as never })]);
    await expect(listGoals()).rejects.toMatchObject({ kind: 'internal' });
  });

  it('envía la entrada y el desfase horario', async () => {
    let sent: Record<string, unknown> = {};
    mockIPC((_c, args) => {
      sent = args as Record<string, unknown>;
      return fakeGoal();
    });
    await saveGoal(null, {
      domainId: 'english', title: 'x', startLevel: '', targetValue: 5, unit: '', deadlineOn: null, priority: 2,
      measureKind: 'manual_checks', measure: {}, milestones: [], cardIds: [], skillKeys: [],
    });
    expect(sent).toMatchObject({ id: null, input: { measureKind: 'manual_checks' } });
    expect(typeof sent.utcOffsetMinutes).toBe('number');
  });
});
