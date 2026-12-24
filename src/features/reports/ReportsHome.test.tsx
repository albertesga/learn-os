import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { ReportsHome } from './ReportsHome';

afterEach(() => clearMocks());

const catalog = [{ id: 'english', name: 'Inglés', isBuiltin: true, options: [] }];

const report = {
  kind: 'monthly', periodStart: '2026-12-01', periodEnd: '2026-12-31',
  activity: { planned: 10, completed: 3, skippedOrDeferred: 2, focusSessions: 4, videoSessions: 1, reviews: 40, applications: 0, captured: 120 },
  domains: [], statusReached: [{ domainId: 'english', status: 'consolidated', count: 2 }], applications: [],
  goals: { active: 1, achieved: 0, paused: 0, achievedInPeriod: [] },
  findings: {
    attention: [{ ruleId: 'plan_completion', domainId: null, text: 'Completaste menos de la mitad.', data: '3 completadas de 10 planificadas', reference: null }],
    suggestions: [{ ruleId: 'suggest_retrieval', domainId: 'english', text: 'Haz una sesión de recuperación activa.', data: '120 tarjetas', reference: 'ROEDIGER-KARPICKE-2006' }],
  },
  milestones: [], yearly: null,
};

function setup() {
  mockIPC((cmd) => {
    switch (cmd) {
      case 'get_learning_profile':
        return { data: { profile: { nickname: '', uiLanguage: 'es', preferredTimeSlots: [] }, domainConfigs: [], goals: [], availability: [], sessions: [], budget: { dailyMinutes: 60, sessionsPerWeek: 5, weeklyMinutes: 300, reviewSharePct: 40, maxNewConcepts: 5 } }, catalog, onboardingStep: 6, onboardingCompletedAt: '2026-12-01T00:00:00Z' };
      case 'list_reports':
        return [{ id: 7, kind: 'monthly', periodStart: '2026-12-01', periodEnd: '2026-12-31', generatedAt: '2026-12-11T08:00:00Z' }];
      case 'get_report':
      case 'generate_report':
        return { id: 7, generatedAt: '2026-12-11T08:00:00Z', report };
      case 'list_timeline':
        return [{ date: '2026-03-02', origin: 'manual', title: 'Primer debate', domainId: null, note: '', milestoneId: 1 }];
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ReportsHome />
    </QueryClientProvider>,
  );
}

describe('ReportsHome', () => {
  it('shows planned and completed apart and separates consumption, recall and application', async () => {
    setup();
    await userEvent.click(await screen.findByRole('button', { name: 'Ver' }));
    expect(await screen.findByText(/Planificado: 10 · Completado: 3/)).toBeInTheDocument();
    expect(screen.getByText(/Consumo: 120 tarjetas capturadas/)).toBeInTheDocument();
    expect(screen.getByText(/Recuerdo: 40 repasos/)).toBeInTheDocument();
    expect(screen.getByText(/Aplicación: 0 aplicaciones/)).toBeInTheDocument();
  });

  it('every finding names its rule and data; suggestions cite a registered source', async () => {
    setup();
    await userEvent.click(await screen.findByRole('button', { name: 'Ver' }));
    expect(await screen.findByText(/Regla «plan cumplido»: 3 completadas de 10 planificadas/)).toBeInTheDocument();
    expect(screen.getByText(/fuente: Roediger y Karpicke \(2006\)/)).toBeInTheDocument();
    expect(screen.queryByText(/puntuación total|nivel de inglés/i)).not.toBeInTheDocument();
  });

  it('lists derived and personal milestones in the timeline', async () => {
    setup();
    expect(await screen.findByText(/Primer debate/)).toBeInTheDocument();
    expect(screen.getByText('personal')).toBeInTheDocument();
  });
});
