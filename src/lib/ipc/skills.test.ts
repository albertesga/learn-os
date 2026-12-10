import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { fakePlan, fakeSkillQueue } from '@/test/fakeSkills';
import { createSkillPlan, getSkillQueue, listSkillPlans } from './skills';

afterEach(() => clearMocks());

describe('skills IPC', () => {
  it('valida cola y planes', async () => {
    mockIPC((cmd) => (cmd === 'get_skill_queue' ? fakeSkillQueue() : [fakePlan()]));
    expect((await getSkillQueue('english')).today).toHaveLength(1);
    expect((await listSkillPlans())[0]?.status).toBe('active');
  });

  it('rechaza un estado de plan desconocido', async () => {
    mockIPC(() => [fakePlan({ status: 'borrado' as never })]);
    await expect(listSkillPlans()).rejects.toMatchObject({ kind: 'internal' });
  });

  it('envía la entrada del plan', async () => {
    let sent: unknown;
    mockIPC((_c, args) => {
      sent = args;
      return fakePlan();
    });
    await createSkillPlan({ skillKey: 'speaking', domainId: 'english', goal: 'x', frequencyPerWeek: 3, difficulty: 2, assessmentKey: 'en_oral_rubric' });
    expect(sent).toMatchObject({ input: { skillKey: 'speaking', frequencyPerWeek: 3 } });
  });
});
