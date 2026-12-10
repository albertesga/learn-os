import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { defaultData, fixtureCatalog } from '@/test/fakeBackend';
import { createCustomDomain, getLearningProfile, saveLearningProfile } from './profile';

afterEach(() => clearMocks());

it('getLearningProfile valida la respuesta', async () => {
  const profile = { data: defaultData(), catalog: fixtureCatalog(), onboardingStep: 0, onboardingCompletedAt: null };
  mockIPC((cmd) => (cmd === 'get_learning_profile' ? profile : undefined));
  await expect(getLearningProfile()).resolves.toEqual(profile);
});

it('saveLearningProfile envía input en camelCase y propaga issues de validación', async () => {
  let received: unknown;
  mockIPC((_cmd, args) => {
    received = args;
    throw { kind: 'validation', message: 'Duración no permitida', issues: [{ path: 'sessions.0.defaultMinutes', message: 'Duración no permitida' }] };
  });
  const input = { data: defaultData(), completedStep: 4, complete: false };
  await expect(saveLearningProfile(input)).rejects.toMatchObject({
    kind: 'validation',
    issues: [{ path: 'sessions.0.defaultMinutes', message: 'Duración no permitida' }],
  });
  expect(received).toMatchObject({ input: { completedStep: 4, complete: false } });
});

it('createCustomDomain envía el nombre', async () => {
  mockIPC((cmd, args) =>
    cmd === 'create_custom_domain'
      ? { id: 'filosofia', name: (args as { input: { name: string } }).input.name, isBuiltin: false, options: [] }
      : undefined,
  );
  await expect(createCustomDomain('Filosofía')).resolves.toMatchObject({ id: 'filosofia', name: 'Filosofía' });
});
