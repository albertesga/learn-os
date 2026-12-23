import { clearMocks } from '@tauri-apps/api/mocks';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { fakeModule, fakePath } from '@/test/fakeLesson';
import { renderWithQuery } from '@/test/renderWithQuery';
import { FillLibrary } from './FillLibrary';

afterEach(() => clearMocks());

/** Library with one topic added and `missing` still to add; the first `failures` attempts fail. */
function setup(missing: number, failures = 0) {
  let added = false;
  let attempts = 0;
  installFakeBackend({}, (cmd) => {
    if (cmd === 'starter_path_get') {
      const modules = [
        fakeModule({ key: 'en-00', imported: true }),
        ...Array.from({ length: missing }, (_, i) => fakeModule({ key: `en-${i + 1}`, order: i + 2, imported: added })),
      ];
      return fakePath([{ domainId: 'english', name: 'Inglés', next: null, completed: false, modules }]);
    }
    if (cmd === 'add_all_path_modules') {
      attempts += 1;
      if (attempts <= failures) throw { kind: 'db', message: 'El disco está lleno.' };
      added = true;
      return { created: missing * 10 - 1, linked: 1 };
    }
    return NOT_HANDLED;
  });
  return renderWithQuery(<FillLibrary />);
}

describe('Añadir todos los temas', () => {
  it('dice cuánto falta, lo añade todo y lo confirma', async () => {
    setup(3);
    expect(await screen.findByRole('heading', { name: 'Te faltan 3 temas con 30 tarjetas' })).toBeInTheDocument();
    expect(screen.getByText(/tus límites diarios no cambian/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Añadir todos los temas' }));
    expect(await screen.findByRole('status')).toHaveTextContent('29 tarjetas añadidas. 1 ya la tenías.');
    expect(screen.queryByRole('button', { name: 'Añadir todos los temas' })).toBeNull();
  });

  it('no aparece si no falta ningún tema', async () => {
    const { container } = setup(0);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('si falla lo dice y deja reintentar', async () => {
    setup(1, 1);
    await userEvent.click(await screen.findByRole('button', { name: 'Añadir todos los temas' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha añadido ninguna tarjeta. El disco está lleno.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('status')).toHaveTextContent('9 tarjetas añadidas');
  });
});
