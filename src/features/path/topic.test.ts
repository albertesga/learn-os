import { expect, it } from 'vitest';
import { fakeModule } from '@/test/fakeLesson';
import { groupSummary, topicGroups } from './topic';

it('resume un bloque con lo recordado y los niveles que cubre', () => {
  const [g] = topicGroups({
    domainId: 'english',
    name: 'Inglés',
    next: null,
    completed: false,
    modules: [
      fakeModule({ key: 'a', era: 'Primeros pasos', level: 'A1', imported: true, remembered: 10 }),
      fakeModule({ key: 'b', era: 'Primeros pasos', level: 'A1–A2', imported: true, remembered: 3 }),
    ],
  });
  expect(groupSummary(g!)).toEqual({ remembered: 13, total: 20, done: 1, level: 'A1–A2' });
  expect(groupSummary({ era: 'Roma', topics: [{ module: fakeModule({ level: null }), title: 'x' }] }).level).toBeNull();
});
