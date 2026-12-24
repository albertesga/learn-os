import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { AnalyticsHome } from './AnalyticsHome';

afterEach(() => clearMocks());

const catalog = [{ id: 'english', name: 'Inglés', isBuiltin: true, options: [] }];

const comparison = (over: Record<string, unknown>) => ({
  currentSuccesses: 4, currentN: 5, previousSuccesses: 1, previousN: 5,
  currentRate: 0.8, previousRate: 0.2, absoluteChange: 0.6,
  differenceInterval: { low: -0.1, high: 0.9 }, trend: 'insufficient', minObservations: 10, ...over,
});

const domain = {
  domainId: 'english', domainName: 'Inglés', period: 'd30',
  windows: { currentStart: 0, currentEnd: 1, previousStart: 0, previousEnd: 0, days: 30 },
  groups: [
    { kind: 'recall', title: 'Recuerdo', indicators: [
      { key: 'recall_all', label: 'Recuerdo de un día para otro', kind: 'recall', unit: '% correcto', description: '', value: { type: 'proportion', comparison: comparison({}) } },
      { key: 'recall_form', label: 'Recuerdo de forma', kind: 'recall', unit: '% correcto', description: '', value: { type: 'no_data' } },
    ] },
    { kind: 'consumption', title: 'Consumo', indicators: [
      { key: 'captured', label: 'Tarjetas tuyas añadidas', kind: 'consumption', unit: 'tarjetas', description: '', value: { type: 'count', current: 2000, previous: 1900, absoluteChange: 100 } },
    ] },
  ],
  practiceByDimension: [],
  rubrics: [{ dimensionKey: 'en_oral', dimensionLabel: 'Producción oral', n: 3, bands: [1, 0, 1, 0, 1], median: 0.5 }],
  rubricNote: 'Evaluación personal con rúbrica; no es una medida validada externamente.',
  limitations: ['Convención de mínimo de observaciones.'],
};

const dashboard = {
  today: '2026-12-11', plan: [{ id: 1, title: 'Repaso', kindLabel: 'Repaso', domainId: 'english', minutes: 15, status: 'done' }],
  planPlanned: 3, planCompleted: 1, overdueReviews: [], availableSessions: [], activeGoals: [], recentCards: [], recentActivity: [],
};

function setup(initialDomainId?: string) {
  mockIPC((cmd) => {
    switch (cmd) {
      case 'get_learning_profile':
        return { data: { profile: { nickname: '', uiLanguage: 'es', preferredTimeSlots: [] }, domainConfigs: [], goals: [], availability: [], sessions: [], budget: { dailyMinutes: 60, sessionsPerWeek: 5, weeklyMinutes: 300, reviewSharePct: 40, maxNewConcepts: 5 } }, catalog, onboardingStep: 6, onboardingCompletedAt: '2026-12-01T00:00:00Z' };
      case 'analytics_dashboard':
        return dashboard;
      case 'analytics_domain':
        return domain;
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AnalyticsHome initialDomainId={initialDomainId} />
    </QueryClientProvider>,
  );
}

describe('AnalyticsHome', () => {
  it('shows planned and completed as separate figures', async () => {
    setup();
    expect(await screen.findByText(/1 completada de 3 planificadas/)).toBeInTheDocument();
  });

  it('declares insufficient data instead of a trend', async () => {
    setup();
    await userEvent.click(await screen.findByRole('button', { name: 'Inglés' }));
    expect(await screen.findAllByText(/Datos insuficientes/)).not.toHaveLength(0);
    expect(screen.queryByText('Mejora')).not.toBeInTheDocument();
    expect(screen.getByText(/al menos 10 respuestas/)).toBeInTheDocument();
  });

  it('opens on the domain it is asked for and says both periods in plain words', async () => {
    setup('english');
    expect(await screen.findByText(/Bien 4 de 5\. Periodo anterior: 1 de 5 \(20 %\)/)).toBeInTheDocument();
    const bar = screen.getAllByTestId('rate-bar')[0]!;
    expect(bar.firstElementChild).toHaveStyle({ width: '80%' });
    expect(bar.lastElementChild).toHaveStyle({ left: '20%' });
    expect(document.body).not.toHaveTextContent(/n =|\bpp\b/);
  });

  it('keeps today at sight and folds the rest', async () => {
    setup();
    expect((await screen.findByText('Repasos vencidos')).closest('details')).toBeNull();
    expect(screen.getByText('Actividad reciente').closest('details')).not.toHaveAttribute('open');
  });

  it('shows no data as such, captured cards as consumption and the rubric disclaimer without a total', async () => {
    setup();
    await userEvent.click(await screen.findByRole('button', { name: 'Inglés' }));
    expect(await screen.findByText('Nada en este periodo: recuerdo de forma.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Consumo' })).toBeInTheDocument();
    expect(screen.getByText(/no es una medida validada externamente/)).toBeInTheDocument();
    expect(screen.queryByText(/puntuación total|nivel de inglés/i)).not.toBeInTheDocument();
  });
});
