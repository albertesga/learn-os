import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { installFakeBackend } from '@/test/fakeBackend';
import { openScreen } from '@/test/openScreen';
import { App } from './App';

// Regression: a render error in Progreso unmounted the whole app, sidebar included, so the user could not leave.
const crash = vi.hoisted(() => ({ on: true }));
vi.mock('@/features/analytics/AnalyticsHome', () => ({
  AnalyticsHome: () => {
    if (crash.on) throw new Error('fallo de prueba');
    return <h1>Evolución recuperada</h1>;
  },
}));

afterEach(() => {
  clearMocks();
  crash.on = true;
});

const start = async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  installFakeBackend({ onboardingCompletedAt: '2026-12-10T10:00:00Z' });
  render(<App />);
  await openScreen('Progreso', 'Evolución');
};

it('un fallo en una pantalla muestra el error y deja navegar a otra', async () => {
  await start();
  expect(await screen.findByText('No se pudo mostrar Evolución')).toBeInTheDocument();
  expect(screen.getByText('fallo de prueba')).toBeInTheDocument();

  // The rail is still there and works.
  await openScreen('Ajustes', 'Métodos');
  expect(screen.queryByText('No se pudo mostrar Evolución')).not.toBeInTheDocument();

  // Coming back gives the screen a fresh chance.
  crash.on = false;
  await openScreen('Progreso', 'Evolución');
  expect(await screen.findByText('Evolución recuperada')).toBeInTheDocument();
});

it('el botón de salida lleva a otra pestaña', async () => {
  await start();
  await userEvent.click(await screen.findByRole('button', { name: 'Ir a Objetivos' }));
  expect(screen.getByRole('tab', { name: 'Objetivos' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.queryByText('No se pudo mostrar Evolución')).not.toBeInTheDocument();
});
