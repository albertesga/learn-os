import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { installSourcesBackend } from '@/test/fakeSources';

afterEach(() => clearMocks());

async function documentary(concepts: string) {
  render(<App />);
  await screen.findByRole('heading', { name: 'Biblioteca' });
  await userEvent.click(screen.getByRole('button', { name: 'Fuentes' }));
  await userEvent.click(await screen.findByRole('button', { name: /Nueva fuente/ }));
  await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
  await userEvent.type(screen.getByLabelText('Título'), 'El Imperio romano');
  if (concepts) await userEvent.type(screen.getByLabelText('Conceptos principales'), concepts);
  await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
  await screen.findByRole('heading', { level: 1, name: 'El Imperio romano' });
}

describe('extraer tarjetas de una fuente', () => {
  it('propone desde conceptos y marcas, y crea tarjetas de dominios distintos solo al aprobar', async () => {
    const backend = installSourcesBackend();
    await documentary('Pax Romana');
    await userEvent.click(screen.getByRole('tab', { name: /Marcas/ }));
    await userEvent.type(screen.getByLabelText('Minuto'), '12:30');
    await userEvent.type(screen.getByLabelText('Etiqueta'), 'Batalla de Actium');
    await userEvent.click(screen.getByRole('button', { name: /Añadir marca/ }));
    await screen.findByText('Batalla de Actium');

    await userEvent.click(screen.getByRole('tab', { name: 'Extraer tarjetas' }));
    await userEvent.click(screen.getByRole('button', { name: /Proponer tarjetas/ }));
    const pending = await screen.findByRole('region', { name: 'Propuestas pendientes' });
    expect(await within(pending).findByText('Pax Romana')).toBeInTheDocument();
    expect(within(pending).getByText('Origen: Marca 12:30')).toBeInTheDocument();
    expect(backend.calls.some((c) => c.cmd === 'approve_candidate')).toBe(false);

    // Regenerating does not duplicate.
    await userEvent.click(screen.getByRole('button', { name: /Proponer tarjetas/ }));
    expect(await screen.findByText('No hay propuestas nuevas.')).toBeInTheDocument();

    await userEvent.click(within(pending).getByRole('button', { name: 'Aprobar «Batalla de Actium»' }));
    await userEvent.selectOptions(screen.getByLabelText('Dominio'), 'history');
    await userEvent.selectOptions(screen.getByLabelText('Tipo de tarjeta'), await screen.findByRole('option', { name: 'Acontecimiento' }));
    await userEvent.click(screen.getByRole('button', { name: 'Abrir editor' }));
    expect(await screen.findByLabelText('Título')).toHaveValue('Batalla de Actium');
    await userEvent.click(screen.getByRole('button', { name: 'Aprobar y crear tarjeta' }));

    await screen.findByRole('region', { name: 'Propuestas aprobadas' });
    await userEvent.type(screen.getByLabelText('Título de la propuesta'), 'to cross the Rubicon');
    await userEvent.click(screen.getByRole('button', { name: /Añadir propuesta/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobar «to cross the Rubicon»' }));
    await userEvent.selectOptions(screen.getByLabelText('Dominio'), 'english');
    await userEvent.selectOptions(screen.getByLabelText('Tipo de tarjeta'), await screen.findByRole('option', { name: 'Idiom' }));
    await userEvent.click(screen.getByRole('button', { name: 'Abrir editor' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobar y crear tarjeta' }));
    await screen.findByRole('region', { name: 'Propuestas aprobadas' });

    const created = backend.calls.filter((c) => c.cmd === 'approve_candidate').map((c) => (c.args.input as { domainId: string }).domainId);
    expect(created).toEqual(['history', 'english']);
    await userEvent.click(screen.getByRole('tab', { name: /Tarjetas \(2\)/ }));
    const linked = screen.getByRole('list', { name: 'Tarjetas enlazadas' });
    expect(within(linked).getByText('Batalla de Actium')).toBeInTheDocument();
    expect(within(linked).getByText('to cross the Rubicon')).toBeInTheDocument();
  });

  it('descartar conserva la propuesta y cancelar no crea tarjeta', async () => {
    const backend = installSourcesBackend();
    await documentary('Senado{enter}Cónsul');
    await userEvent.click(screen.getByRole('tab', { name: 'Extraer tarjetas' }));
    await userEvent.click(screen.getByRole('button', { name: /Proponer tarjetas/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Descartar «Senado»' }));
    const rejected = await screen.findByRole('region', { name: 'Propuestas descartadas' });
    expect(within(rejected).getByText('Senado')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Aprobar «Cónsul»' }));
    await userEvent.selectOptions(screen.getByLabelText('Dominio'), 'history');
    await userEvent.selectOptions(screen.getByLabelText('Tipo de tarjeta'), await screen.findByRole('option', { name: 'Nota' }));
    await userEvent.click(screen.getByRole('button', { name: 'Abrir editor' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByRole('button', { name: 'Aprobar «Cónsul»' })).toBeInTheDocument();
    expect(backend.calls.some((c) => c.cmd === 'approve_candidate')).toBe(false);
  });

  it('avisa qué añadir si la fuente está vacía', async () => {
    installSourcesBackend();
    await documentary('');
    await userEvent.click(screen.getByRole('tab', { name: 'Extraer tarjetas' }));
    await userEvent.click(screen.getByRole('button', { name: /Proponer tarjetas/ }));
    expect(await screen.findByText(/No hay nada que proponer/)).toBeInTheDocument();
  });
});
