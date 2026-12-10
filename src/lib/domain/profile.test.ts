import { describe, expect, it } from 'vitest';
import { defaultData } from '@/test/fakeBackend';
import { allocatedMinutes, checkStep, moveDomain, selectedDomains, setCefrGoal, STEP, toggleDomain, weeklyAvailability } from './profile';

describe('ranking de dominios', () => {
  it('asigna prioridades contiguas al seleccionar y deseleccionar', () => {
    let d = toggleDomain(defaultData(), 'english');
    d = toggleDomain(d, 'history');
    d = toggleDomain(d, 'humor');
    expect(selectedDomains(d).map((c) => [c.domainId, c.priorityRank])).toEqual([
      ['english', 1],
      ['history', 2],
      ['humor', 3],
    ]);
    d = toggleDomain(d, 'english');
    expect(selectedDomains(d).map((c) => [c.domainId, c.priorityRank])).toEqual([
      ['history', 1],
      ['humor', 2],
    ]);
  });

  it('sube Historia por encima de Inglés sin empates', () => {
    let d = toggleDomain(toggleDomain(defaultData(), 'english'), 'history');
    d = moveDomain(d, 'history', -1);
    expect(selectedDomains(d).map((c) => [c.domainId, c.priorityRank])).toEqual([
      ['history', 1],
      ['english', 2],
    ]);
    expect(moveDomain(d, 'history', -1)).toBe(d);
  });
});

describe('objetivos CEFR', () => {
  it('guarda niveles por destreza por separado y elimina objetivos vacíos', () => {
    let d = setCefrGoal(defaultData(), 'english', 'listening', { currentLevel: 'B2' });
    d = setCefrGoal(d, 'english', 'speaking', { currentLevel: 'B1' });
    expect(d.goals).toHaveLength(2);
    d = setCefrGoal(d, 'english', 'speaking', { currentLevel: null });
    expect(d.goals.map((g) => g.skillKey)).toEqual(['listening']);
  });

  it('avisa si el objetivo es inferior al nivel actual', () => {
    const d = setCefrGoal(defaultData(), 'english', null, { currentLevel: 'C1', targetLevel: 'B2' });
    const check = checkStep(STEP.domainConfig, d);
    expect(check.errors).toEqual({});
    expect(check.warnings).toHaveLength(1);
  });
});

describe('presupuesto', () => {
  it('calcula disponibilidad semanal solo con días de estudio', () => {
    expect(weeklyAvailability(defaultData())).toBe(150);
  });

  it('bloquea si la asignación supera el presupuesto e indica cuánto sobra', () => {
    let d = toggleDomain(toggleDomain(defaultData(), 'english'), 'history');
    d = { ...d, domainConfigs: d.domainConfigs.map((c) => ({ ...c, weeklyMinutes: c.isSelected ? 120 : 0 })) };
    d = { ...d, budget: { ...d.budget, weeklyMinutes: 180 } };
    expect(allocatedMinutes(d)).toBe(240);
    expect(checkStep(STEP.budget, d).errors['budget.weeklyMinutes']).toContain('sobran 60 min');
  });

  it('solo avisa si el presupuesto supera la disponibilidad', () => {
    const d = { ...defaultData(), budget: { ...defaultData().budget, weeklyMinutes: 300 } };
    const check = checkStep(STEP.budget, d);
    expect(check.errors).toEqual({});
    expect(check.warnings[0]).toContain('300 min');
    expect(check.warnings[1]).toContain('30 min diarios × 5 días');
  });
});

describe('validación por paso', () => {
  it('exige nombre, al menos un dominio y una sesión activa', () => {
    const d = defaultData();
    expect(checkStep(STEP.profile, d).errors['profile.nickname']).toBeDefined();
    expect(checkStep(STEP.domains, d).errors.domainConfigs).toBeDefined();
    const off = { ...d, sessions: d.sessions.map((s) => ({ ...s, enabled: false })) };
    expect(checkStep(STEP.formats, off).errors.sessions).toBeDefined();
  });
});
