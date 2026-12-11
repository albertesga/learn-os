import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { installFakeBackend } from '@/test/fakeBackend';
import { App } from './App';

// Regression: a render error in Progreso unmounted the whole app, sidebar included, so the user could not leave.
const crash = vi.hoisted(() => ({ on: true }));
vi.mock('@/features/analytics/AnalyticsHome', () => ({
  AnalyticsHome: () => {
    if (crash.on) throw new Error('fallo de prueba');
    return <h1>Progreso recuperado</h1>;
  },
}));

afterEach(() => {
  clearMocks();
  crash.on = true;
});

it('un fallo en una sección muestra el error y deja navegar a otra', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  installFakeBackend();
  render(<App />);
  const nav = await screen.findByRole('navigation', { name: 'Principal' });
  await userEvent.click(within(nav).getByRole('button', { name: 'Progreso' }));
  expect(await screen.findByText('No se pudo mostrar Progreso')).toBeInTheDocument();
  expect(screen.getByText('fallo de prueba')).toBeInTheDocument();

  // The sidebar is still there and works.
  await userEvent.click(within(nav).getByRole('button', { name: 'Métodos' }));
  expect(screen.queryByText('No se pudo mostrar Progreso')).not.toBeInTheDocument();

  // Coming back gives the screen a fresh chance.
  crash.on = false;
  await userEvent.click(within(nav).getByRole('button', { name: 'Progreso' }));
  expect(await screen.findByText('Progreso recuperado')).toBeInTheDocument();
});

it('el botón de salida lleva a otra sección', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  installFakeBackend();
  render(<App />);
  const nav = await screen.findByRole('navigation', { name: 'Principal' });
  await userEvent.click(within(nav).getByRole('button', { name: 'Progreso' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Ir a Plan' }));
  expect(within(nav).getByRole('button', { name: 'Plan' })).toHaveAttribute('aria-current', 'page');
  expect(screen.queryByText('No se pudo mostrar Progreso')).not.toBeInTheDocument();
});
