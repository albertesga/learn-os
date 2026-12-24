import { mockIPC } from '@tauri-apps/api/mocks';
import { lessonAnswer } from './fakeLesson';
import type { LearningDomain, LearningProfile, ProfileData, SaveProfileInput } from '@/lib/ipc/profile';

const opt = (id: number, groupKey: string, key: string, label: string) => ({ id, groupKey, key, label, isBuiltin: true });

export function fixtureCatalog(): LearningDomain[] {
  return [
    {
      id: 'english',
      name: 'Inglés',
      isBuiltin: true,
      options: [opt(1, 'english_skill', 'listening', 'Listening'), opt(2, 'english_skill', 'speaking', 'Speaking')],
    },
    { id: 'history', name: 'Historia', isBuiltin: true, options: [opt(10, 'history_period', 'roman', 'Civilización romana')] },
    { id: 'rhetoric', name: 'Retórica', isBuiltin: true, options: [opt(20, 'rhetoric_capability', 'debate', 'Debate')] },
    { id: 'humor', name: 'Humor', isBuiltin: true, options: [opt(30, 'humor_style', 'irony', 'Ironía')] },
  ];
}

export function defaultData(catalog = fixtureCatalog()): ProfileData {
  return {
    profile: { nickname: '', uiLanguage: 'es', preferredTimeSlots: [] },
    domainConfigs: catalog.map((d) => ({
      domainId: d.id,
      isSelected: false,
      priorityRank: null,
      interestLevel: 3,
      perceivedLevel: null,
      desiredOutcome: '',
      weeklyMinutes: 0,
      preferredFormat: 'focus' as const,
      studyMaterial: '',
      selectedOptions: [],
    })),
    goals: [],
    availability: Array.from({ length: 7 }, (_, d) => ({
      dayOfWeek: d,
      isStudyDay: d < 5,
      availableMinutes: d < 5 ? 30 : 0,
    })),
    sessions: [
      { sessionType: 'focus', enabled: true, defaultMinutes: 25, preferredDays: [], defaultActivity: '', sources: [] },
      { sessionType: 'video', enabled: true, defaultMinutes: 30, preferredDays: [], defaultActivity: '', sources: ['documentaries'] },
      { sessionType: 'walk_talk', enabled: true, defaultMinutes: 20, preferredDays: [], defaultActivity: '', sources: [] },
    ],
    budget: { dailyMinutes: 30, sessionsPerWeek: 5, weeklyMinutes: 150, reviewSharePct: 30, maxNewConcepts: 5 },
  };
}

/** In-memory stand-in for the Rust backend, persisting across renders like the real database. */
export const NOT_HANDLED = Symbol('not handled');
export type ExtraHandler = (cmd: string, args: Record<string, unknown>) => unknown;

export function installFakeBackend(initial?: Partial<LearningProfile>, extra?: ExtraHandler) {
  const catalog = initial?.catalog ?? fixtureCatalog();
  const state: { profile: LearningProfile; saves: SaveProfileInput[] } = {
    profile: {
      data: defaultData(catalog),
      catalog,
      onboardingStep: 0,
      onboardingCompletedAt: null,
      ...initial,
    },
    saves: [],
  };
  let nextId = 100;
  mockIPC((cmd, args) => {
    if (extra) {
      const handled = extra(cmd, (args ?? {}) as Record<string, unknown>);
      if (handled !== NOT_HANDLED) return handled;
    }
    const input = (args as { input?: Record<string, unknown> }).input;
    switch (cmd) {
      case 'list_captures':
        return { items: [], counts: { pending: 0, postponed: 0, processed: 0, archived: 0 } };
      case 'app_info':
        return { appVersion: '0.1.0', schemaVersion: 3 };
      case 'get_learning_profile':
        return structuredClone(state.profile);
      case 'save_learning_profile': {
        const s = input as unknown as SaveProfileInput;
        state.saves.push(structuredClone(s));
        state.profile = {
          ...state.profile,
          data: structuredClone(s.data),
          onboardingStep: Math.max(state.profile.onboardingStep, s.completedStep),
          onboardingCompletedAt: s.complete
            ? (state.profile.onboardingCompletedAt ?? '2026-12-10T10:00:00.000Z')
            : state.profile.onboardingCompletedAt,
        };
        return { profile: structuredClone(state.profile), warnings: [] };
      }
      case 'create_custom_domain': {
        const name = String(input?.name).trim();
        if (state.profile.catalog.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
          throw { kind: 'validation', message: `Ya existe un dominio llamado «${name}»`, issues: [{ path: 'name', message: 'dup' }] };
        }
        const id = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const domain = { id, name, isBuiltin: false, options: [] };
        state.profile.catalog.push(domain);
        state.profile.data.domainConfigs.push({ ...defaultData([domain]).domainConfigs[0]! });
        return domain;
      }
      case 'add_domain_option': {
        const domain = state.profile.catalog.find((d) => d.id === input?.domainId);
        const option = { id: nextId++, groupKey: String(input?.groupKey), key: 'custom', label: String(input?.label), isBuiltin: false };
        domain?.options.push(option);
        return option;
      }
      case 'list_goals':
      case 'list_goal_templates':
        return [];
      default:
        return lessonAnswer(cmd);
    }
  });
  return state;
}
