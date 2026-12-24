import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { fixtureCatalog, installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { englishRegistry, genericRegistry } from '@/test/fakeRegistry';
import { openScreen } from '@/test/openScreen';

afterEach(() => clearMocks());

function install() {
  const catalog = [...fixtureCatalog(), { id: 'filosofia', name: 'Filosofía', isBuiltin: false, options: [] }];
  installFakeBackend({ catalog, onboardingCompletedAt: '2026-12-10T10:00:00Z' }, (cmd, args) => {
    if (cmd !== 'get_methodology_registry') return NOT_HANDLED;
    return args.domainId === 'english' ? englishRegistry() : genericRegistry(String(args.domainId));
  });
}

async function openMethods() {
  render(<App />);
  await openScreen('Ajustes', 'Métodos');
  await screen.findByRole('heading', { name: 'Métodos' });
}

describe('explorador de métodos', () => {
  it('muestra métodos con fuerza de evidencia, población y referencias', async () => {
    install();
    await openMethods();
    const card = await screen.findByRole('article', { name: /Recuperación de significado/ });
    expect(within(card).getByText('Evidencia fuerte')).toBeInTheDocument();
    expect(within(card).getByText(/alumnado escolar/)).toBeInTheDocument();
    expect(within(card).getByText('Conocimiento receptivo')).toBeInTheDocument();
    expect(within(card).getByText(/Webb, S\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Métodos del núcleo común' })).toBeInTheDocument();
    expect(screen.getByText(/nunca asigna ni certifica/)).toBeInTheDocument();
  });

  it('marca las referencias solo con metadatos y no muestra sus hallazgos', async () => {
    install();
    await openMethods();
    const card = await screen.findByRole('article', { name: /Listening/ });
    expect(within(card).getByText('Evidencia limitada / emergente')).toBeInTheDocument();
    expect(within(card).getByText('Solo metadatos')).toBeInTheDocument();
    expect(within(card).getByText('Hallazgos pendientes de verificar.')).toBeInTheDocument();
    expect(within(card).queryByText('Hallazgos pendientes.')).toBeNull();
  });

  it('un dominio personalizado usa el motor genérico con los mismos componentes', async () => {
    install();
    await openMethods();
    await screen.findByRole('article', { name: /Recuperación de significado/ });
    await userEvent.selectOptions(screen.getByLabelText('Dominio'), 'filosofia');
    expect(await screen.findByText(/no tiene motor propio/)).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Autoexplicación' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Métodos del núcleo común' })).toBeNull();
  });
});
