import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { openScreen } from '@/test/openScreen';
import { App } from './App';

afterEach(() => clearMocks());

const done = { onboardingCompletedAt: '2026-12-10T10:00:00Z' };
const rail = () => screen.findByRole('navigation', { name: 'Principal' });

describe('arranque', () => {
  it('la primera vez pregunta qué aprender, sin navegación, y acaba en la sesión de hoy', async () => {
    installFakeBackend();
    render(<App />);
    expect(await screen.findByRole('heading', { name: '¿Qué quieres aprender?' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Humor/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Seguir' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Ver mi primera sesión' }));
    expect(await screen.findByRole('heading', { name: 'Hoy toca inglés' })).toBeInTheDocument();
  });

  it('con el perfil completo abre Hoy y cierra una sola vez la sesión que quedó abierta', async () => {
    const cmds: string[] = [];
    installFakeBackend(done, (cmd) => {
      cmds.push(cmd);
      return cmd === 'close_abandoned_lesson' ? true : NOT_HANDLED;
    });
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Hoy toca inglés' })).toBeInTheDocument();
    await openScreen('Aprender');
    await openScreen('Hoy');
    expect(cmds.filter((c) => c === 'close_abandoned_lesson')).toHaveLength(1);
  });

  it('si el perfil no se puede leer lo dice y deja reintentar', async () => {
    let broken = true;
    installFakeBackend(done, (cmd) => {
      if (cmd === 'get_learning_profile' && broken) throw { kind: 'db', message: 'Base de datos bloqueada' };
      return NOT_HANDLED;
    });
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Base de datos bloqueada');
    broken = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Hoy toca inglés' })).toBeInTheDocument();
  });
});

describe('navegación', () => {
  it('cinco secciones, Capturar y Ajustes', async () => {
    installFakeBackend(done);
    render(<App />);
    const buttons = within(await rail()).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Hoy', 'Aprender', 'Practicar', 'Biblioteca', 'Progreso', 'Capturar', 'Ajustes']);
    expect(buttons[0]).toHaveAttribute('aria-current', 'page');
  });

  // Every screen of the app, old names included, two presses away at most.
  it.each([
    ['Practicar', ['Ejercicios', 'Repasar', 'Sesión a medida', 'Por metodología']],
    ['Biblioteca', ['Tarjetas', 'Por ordenar', 'Fuentes', 'Vídeos', 'Mapa de conexiones']],
    ['Progreso', ['Objetivos', 'Evolución', 'Informes', 'Calendario']],
    ['Ajustes', ['Perfil', 'Tiempo y repaso', 'Métodos', 'Datos y copias']],
  ])('%s abre sus pantallas con una pulsación más', async (section, tabs) => {
    installFakeBackend(done);
    render(<App />);
    await openScreen(section);
    const list = await screen.findByRole('tablist', { name: section });
    expect(within(list).getAllByRole('tab').map((t) => t.textContent)).toEqual(tabs);
    for (const t of tabs) {
      await openScreen(section, t);
      expect(screen.getByRole('tab', { name: t })).toHaveAttribute('aria-selected', 'true');
      expect(screen.queryByText(/^No se pudo mostrar/)).not.toBeInTheDocument();
    }
  });

  it('las pestañas se recorren con las flechas', async () => {
    installFakeBackend(done);
    render(<App />);
    await openScreen('Progreso');
    (await screen.findByRole('tab', { name: 'Objetivos' })).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Evolución' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Evolución' })).toHaveAttribute('aria-selected', 'true');
  });

  it('la versión está en Ajustes', async () => {
    installFakeBackend(done);
    render(<App />);
    await openScreen('Ajustes');
    await waitFor(() => expect(screen.getByTestId('app-version')).toHaveTextContent('LEARN OS v0.1.0 · esquema 3'));
  });
});

it('la sesión ocupa toda la ventana y al terminar vuelve a Hoy', async () => {
  installFakeBackend(done);
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
  expect(await screen.findByRole('progressbar', { name: 'Avance de la sesión' })).toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument();
  await userEvent.keyboard('1{Enter}{Enter}');
  await userEvent.click(await screen.findByRole('button', { name: 'Terminar por hoy' }));
  expect(await screen.findByRole('heading', { name: 'Hoy toca inglés' })).toBeInTheDocument();
});
