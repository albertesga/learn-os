import type { DomainConfig, LevelGoal, ProfileData, SessionType } from '@/lib/ipc/profile';

// Mirrors src-tauri/src/domain/profile.rs (the backend is the source of truth).
export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export const FOCUS_MINUTES = [15, 25, 45, 60] as const;
export const WALK_TALK_MINUTES = [10, 20, 30, 45, 60] as const;
export const VIDEO_MINUTES = { min: 15, max: 60 } as const;
export const VIDEO_SOURCES = ['documentaries', 'youtube', 'lectures', 'talks', 'interviews'] as const;
export const TIME_SLOTS = ['morning', 'midday', 'afternoon', 'night'] as const;

export const STEPS = [
  { id: 1, title: 'Perfil' },
  { id: 2, title: 'Áreas' },
  { id: 3, title: 'Configuración' },
  { id: 4, title: 'Formatos' },
  { id: 5, title: 'Tiempo' },
  { id: 6, title: 'Resumen' },
] as const;
export const STEP = { profile: 1, domains: 2, domainConfig: 3, formats: 4, budget: 5, summary: 6 } as const;

export const LABELS = {
  timeSlot: { morning: 'Mañana', midday: 'Mediodía', afternoon: 'Tarde', night: 'Noche' } as Record<string, string>,
  session: { focus: 'Estudio', video: 'Vídeo', walk_talk: 'Walk & Talk' } as Record<SessionType, string>,
  source: {
    documentaries: 'Documentales',
    youtube: 'YouTube',
    lectures: 'Clases',
    talks: 'Charlas',
    interviews: 'Entrevistas',
  } as Record<string, string>,
  day: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
  dayLong: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  language: { es: 'Español', en: 'English' } as Record<string, string>,
};

export const GROUP_LABELS: Record<string, string> = {
  english_skill: 'Destrezas',
  history_period: 'Periodos y enfoques',
  rhetoric_capability: 'Capacidades',
  humor_style: 'Estilos',
  topic: 'Temas propios',
};

export function selectedDomains(data: ProfileData): DomainConfig[] {
  return data.domainConfigs
    .filter((c) => c.isSelected)
    .sort((a, b) => (a.priorityRank ?? 99) - (b.priorityRank ?? 99));
}

/** Selects or deselects a domain keeping ranks contiguous (1..n). */
export function toggleDomain(data: ProfileData, domainId: string): ProfileData {
  const configs = data.domainConfigs.map((c) => ({ ...c }));
  const target = configs.find((c) => c.domainId === domainId);
  if (!target) return data;
  if (target.isSelected) {
    const removed = target.priorityRank ?? Infinity;
    target.isSelected = false;
    target.priorityRank = null;
    for (const c of configs) if (c.priorityRank !== null && c.priorityRank > removed) c.priorityRank -= 1;
  } else {
    target.isSelected = true;
    target.priorityRank = configs.filter((c) => c.isSelected).length;
  }
  return { ...data, domainConfigs: configs };
}

/** Moves a selected domain up (-1) or down (+1) in the ranking. */
export function moveDomain(data: ProfileData, domainId: string, delta: -1 | 1): ProfileData {
  const order = selectedDomains(data).map((c) => c.domainId);
  const i = order.indexOf(domainId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= order.length) return data;
  [order[i], order[j]] = [order[j]!, order[i]!];
  return {
    ...data,
    domainConfigs: data.domainConfigs.map((c) =>
      c.isSelected ? { ...c, priorityRank: order.indexOf(c.domainId) + 1 } : c,
    ),
  };
}

export function updateDomainConfig(data: ProfileData, domainId: string, patch: Partial<DomainConfig>): ProfileData {
  return {
    ...data,
    domainConfigs: data.domainConfigs.map((c) => (c.domainId === domainId ? { ...c, ...patch } : c)),
  };
}

export function toggleOption(data: ProfileData, domainId: string, optionId: number): ProfileData {
  const config = data.domainConfigs.find((c) => c.domainId === domainId);
  if (!config) return data;
  const has = config.selectedOptions.some((o) => o.optionId === optionId);
  const selectedOptions = has
    ? config.selectedOptions.filter((o) => o.optionId !== optionId)
    : [...config.selectedOptions, { optionId, importance: null }];
  return updateDomainConfig(data, domainId, { selectedOptions });
}

export function findGoal(data: ProfileData, domainId: string, skillKey: string | null): LevelGoal | undefined {
  return data.goals.find((g) => g.domainId === domainId && g.skillKey === skillKey);
}

/** Sets CEFR levels for a domain-wide (skillKey null) or per-skill goal; removes empty goals. */
export function setCefrGoal(
  data: ProfileData,
  domainId: string,
  skillKey: string | null,
  patch: Partial<Pick<LevelGoal, 'currentLevel' | 'targetLevel'>>,
): ProfileData {
  const existing = findGoal(data, domainId, skillKey) ?? {
    domainId,
    skillKey,
    framework: 'cefr',
    currentLevel: null,
    targetLevel: null,
  };
  const next = { ...existing, ...patch, framework: 'cefr' };
  const others = data.goals.filter((g) => !(g.domainId === domainId && g.skillKey === skillKey));
  const goals = next.currentLevel || next.targetLevel ? [...others, next] : others;
  return { ...data, goals };
}

/**
 * Sets the daily time and spreads the week evenly over the chosen domains, in 5-minute blocks.
 * Used by the welcome: every value can be changed later in Settings.
 */
export function applyDailyMinutes(data: ProfileData, dailyMinutes: number): ProfileData {
  const chosen = selectedDomains(data);
  const studyDays = data.availability.filter((d) => d.isStudyDay).length || 1;
  const weeklyMinutes = dailyMinutes * studyDays;
  const share = Math.floor(weeklyMinutes / Math.max(1, chosen.length) / 5) * 5;
  return {
    ...data,
    availability: data.availability.map((d) => (d.isStudyDay ? { ...d, availableMinutes: dailyMinutes } : d)),
    budget: { ...data.budget, dailyMinutes, weeklyMinutes, sessionsPerWeek: studyDays },
    domainConfigs: data.domainConfigs.map((c) => ({ ...c, weeklyMinutes: c.isSelected ? share : 0 })),
  };
}

export const weeklyAvailability = (data: ProfileData) =>
  data.availability.filter((d) => d.isStudyDay).reduce((s, d) => s + d.availableMinutes, 0);

export const allocatedMinutes = (data: ProfileData) =>
  data.domainConfigs.filter((c) => c.isSelected).reduce((s, c) => s + c.weeklyMinutes, 0);

export const cefrIndex = (level: string | null | undefined) =>
  level ? CEFR_LEVELS.indexOf(level as (typeof CEFR_LEVELS)[number]) : -1;

export interface StepCheck {
  errors: Record<string, string>;
  warnings: string[];
}

/** Immediate client-side feedback for one step. The backend revalidates everything. */
export function checkStep(step: number, data: ProfileData): StepCheck {
  const errors: Record<string, string> = {};
  const warnings: string[] = [];
  if (step === STEP.profile) {
    const n = data.profile.nickname.trim().length;
    if (n > 60) errors['profile.nickname'] = 'Máximo 60 caracteres';
  }
  if (step === STEP.domains && !data.domainConfigs.some((c) => c.isSelected)) {
    errors.domainConfigs = 'Selecciona al menos un área de aprendizaje';
  }
  if (step === STEP.domainConfig) {
    for (const g of data.goals) {
      if (g.targetLevel && g.currentLevel && cefrIndex(g.targetLevel) < cefrIndex(g.currentLevel)) {
        warnings.push('Tu objetivo de inglés es inferior a tu nivel actual.');
      }
    }
  }
  if (step === STEP.formats) {
    if (!data.sessions.some((s) => s.enabled)) errors.sessions = 'Activa al menos un tipo de sesión';
  }
  if (step === STEP.budget) {
    const allocated = allocatedMinutes(data);
    const budget = data.budget.weeklyMinutes;
    if (allocated > budget) {
      errors['budget.weeklyMinutes'] =
        `Los dominios suman ${allocated} min/semana y el presupuesto es ${budget} min: sobran ${allocated - budget} min`;
    }
    const available = weeklyAvailability(data);
    if (budget > available) {
      warnings.push(`El presupuesto semanal (${budget} min) supera tu disponibilidad (${available} min).`);
    }
    const studyDays = data.availability.filter((d) => d.isStudyDay).length;
    if (budget > data.budget.dailyMinutes * studyDays) {
      warnings.push(
        `El presupuesto semanal supera ${data.budget.dailyMinutes} min diarios × ${studyDays} días de estudio.`,
      );
    }
  }
  return { errors, warnings };
}
