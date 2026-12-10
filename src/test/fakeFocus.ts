import type { DailyPlan, FocusResults, FocusSession, FocusSetup, FocusStartInput, ScopeItems, StageState } from '@/lib/ipc/focus';
import { NOT_HANDLED } from './fakeBackend';

const LABELS: Record<string, string> = {
  warm_up: 'Calentamiento',
  input: 'Input',
  understanding: 'Comprensión',
  retrieval: 'Recuperación',
  application: 'Aplicación',
  reflection: 'Reflexión',
};

export function focusSetup(over: Partial<FocusSetup> = {}): FocusSetup {
  const m = (key: string, label: string, interaction: 'recall' | 'structured' = 'recall') => ({
    key,
    label,
    description: '',
    interaction,
    evidenceStrength: 'strong' as const,
  });
  return {
    domainId: 'english',
    stages: [
      { key: 'warm_up', label: 'Calentamiento', description: 'Repasar', weight: 2, offersMethods: true, methods: [m('en_meaning_recall', 'Recuperación de significado (inglés → español)')] },
      { key: 'input', label: 'Input', description: 'Estudiar', weight: 3, offersMethods: false, methods: [] },
      { key: 'understanding', label: 'Comprensión', description: 'Explicar', weight: 2, offersMethods: true, methods: [m('ge_self_explanation', 'Autoexplicación', 'structured')] },
      { key: 'retrieval', label: 'Recuperación', description: 'Sin fuente', weight: 3, offersMethods: true, methods: [m('en_meaning_recall', 'Recuperación de significado (inglés → español)'), m('ge_recall', 'Recuperación')] },
      { key: 'application', label: 'Aplicación', description: 'Producir', weight: 3, offersMethods: true, methods: [m('ge_self_explanation', 'Autoexplicación', 'structured')] },
      { key: 'reflection', label: 'Reflexión', description: 'Qué costó', weight: 1, offersMethods: false, methods: [] },
    ],
    presetMinutes: [15, 25, 45, 60],
    minMinutes: 5,
    maxMinutes: 240,
    defaultMinutes: 25,
    dueCount: 0,
    newCount: 2,
    maxNewConcepts: 5,
    ...over,
  };
}

export function emptyResults(over: Partial<FocusResults> = {}): FocusResults {
  return {
    reviewsCompleted: 0,
    reviewsSuccess: 0,
    reviewsPartial: 0,
    reviewsFail: 0,
    delayedReviewsSuccess: 0,
    tasksCompleted: 0,
    productionsSuccess: 0,
    byDimension: [],
    ...over,
  };
}

export function focusSession(over: Partial<FocusSession> = {}): FocusSession {
  return {
    id: 1,
    domainId: 'english',
    domainName: 'Inglés',
    origin: 'domain',
    topicId: null,
    topicName: null,
    itemId: null,
    itemTitle: null,
    objective: '',
    plannedMinutes: 15,
    status: 'active',
    notes: '',
    difficulties: '',
    reflection: '',
    confidence: null,
    startedAt: '2026-12-10T10:00:00.000Z',
    endedAt: null,
    activeSeconds: 0,
    running: true,
    computedAt: '2026-12-10T10:00:00.000Z',
    currentPosition: 0,
    stages: [],
    scopeCount: 3,
    attempts: [],
    studied: [],
    created: [],
    concepts: [],
    newConcepts: [],
    results: emptyResults(),
    ...over,
  };
}

/** Stateful stand-in for the Focus commands (rules are simplified: Rust is the source of truth). */
export function installFocusFake(opts: { setup?: FocusSetup; plan?: DailyPlan; open?: FocusSession | null; scope?: ScopeItems } = {}) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  const state: { session: FocusSession | null; history: FocusSession[] } = { session: opts.open ?? null, history: [] };
  const setup = opts.setup ?? focusSetup();
  const advance = (s: FocusSession, position: number, to: StageState) => {
    const stages = s.stages.map((st) => (st.position === position ? { ...st, state: to } : st));
    const next = stages.find((st) => st.state === 'pending');
    const withNext = next ? stages.map((st) => (st.position === next.position ? { ...st, state: 'current' as const } : st)) : stages;
    return { ...s, stages: withNext, currentPosition: next ? next.position : null };
  };
  const handler = (cmd: string, args: Record<string, unknown>): unknown => {
    const input = args.input as Record<string, unknown> | undefined;
    if (cmd.includes('focus') || cmd === 'list_review_queue') calls.push({ cmd, args });
    switch (cmd) {
      case 'get_focus_setup':
        return { ...setup, domainId: args.domainId };
      case 'get_focus_daily_plan':
        return opts.plan ?? { status: 'unavailable', reason: 'Completa tu perfil de aprendizaje para recibir un plan diario' };
      case 'get_open_focus_session':
        return state.session && state.session.status !== 'completed' ? state.session : null;
      case 'preview_focus_plan': {
        const i = input as unknown as FocusStartInput;
        if (i.plannedMinutes < 5 || i.plannedMinutes > 240) throw { kind: 'validation', message: 'La duración debe estar entre 5 y 240 minutos', issues: [{ path: 'plannedMinutes', message: 'x' }] };
        if (i.stages.length === 0) throw { kind: 'validation', message: 'Elige al menos una etapa', issues: [{ path: 'stages', message: 'x' }] };
        const each = Math.floor(i.plannedMinutes / i.stages.length);
        return i.stages.map((st, p) => ({
          position: p,
          stage: st.stage,
          methodKey: st.methodKey ?? null,
          minutes: p === i.stages.length - 1 ? i.plannedMinutes - each * (i.stages.length - 1) : each,
          label: LABELS[st.stage] ?? st.stage,
          methodLabel: st.methodKey ?? null,
        }));
      }
      case 'start_focus_session': {
        const i = input as unknown as FocusStartInput;
        state.session = focusSession({
          domainId: i.domainId,
          origin: i.origin,
          objective: i.objective ?? '',
          plannedMinutes: i.plannedMinutes,
          itemId: i.itemId ?? null,
          stages: i.stages.map((st, p) => ({
            position: p,
            stage: st.stage,
            label: LABELS[st.stage] ?? st.stage,
            methodKey: st.methodKey ?? null,
            methodLabel: st.methodKey ?? null,
            plannedMinutes: Math.max(1, Math.floor(i.plannedMinutes / i.stages.length)),
            state: p === 0 ? 'current' : 'pending',
            activeSeconds: 0,
          })),
        });
        return state.session;
      }
      case 'get_focus_session':
        return state.session?.id === args.sessionId ? state.session : state.history.find((h) => h.id === args.sessionId);
      case 'record_focus_event': {
        let s = state.session!;
        const kind = input?.kind;
        if (kind === 'pause') s = { ...s, status: 'paused', running: false };
        if (kind === 'resume') s = { ...s, status: 'active', running: true };
        if (kind === 'stage_complete') s = advance(s, Number(input?.position), 'done');
        if (kind === 'stage_skip') s = advance(s, Number(input?.position), 'skipped');
        state.session = s;
        return s;
      }
      case 'save_focus_notes':
        state.session = { ...state.session!, notes: String(input?.notes) };
        return null;
      case 'list_focus_scope_items':
        return opts.scope ?? { newItems: [], newTotal: 0, maxNewConcepts: 5, otherItems: [] };
      case 'mark_focus_item':
        return null;
      case 'complete_focus_session': {
        const s: FocusSession = {
          ...state.session!,
          status: 'completed',
          running: false,
          endedAt: '2026-12-10T10:40:00.000Z',
          activeSeconds: 40 * 60,
          difficulties: String(input?.difficulties ?? ''),
          reflection: String(input?.reflection ?? ''),
          confidence: (input?.confidence as number | null) ?? null,
          results: emptyResults({ reviewsCompleted: 8, reviewsSuccess: 3, reviewsFail: 5, tasksCompleted: 1 }),
        };
        state.session = s;
        state.history.unshift(s);
        return s;
      }
      case 'list_focus_sessions':
        return state.history.map((h) => ({
          id: h.id,
          domainId: h.domainId,
          domainName: h.domainName,
          origin: h.origin,
          topicName: h.topicName,
          itemTitle: h.itemTitle,
          objective: h.objective,
          status: h.status,
          plannedMinutes: h.plannedMinutes,
          activeSeconds: h.activeSeconds,
          startedAt: h.startedAt,
          endedAt: h.endedAt,
          stagesDone: 0,
          stagesTotal: h.stages.length,
          newConcepts: 0,
          confidence: h.confidence,
          results: h.results,
        }));
      default:
        return NOT_HANDLED;
    }
  };
  return { calls, state, handler };
}
