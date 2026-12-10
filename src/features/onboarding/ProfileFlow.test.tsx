import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Providers } from '@/app/providers';
import { defaultData, installFakeBackend } from '@/test/fakeBackend';
import { ProfileFlow } from './ProfileFlow';

afterEach(() => clearMocks());

const renderFlow = () => render(<Providers><ProfileFlow /></Providers>);
const next = () => userEvent.click(screen.getByRole('button', { name: /Siguiente/ }));

describe('onboarding', () => {
  it('no avanza sin nombre y guarda el paso al avanzar', async () => {
    const backend = installFakeBackend();
    renderFlow();
    await screen.findByRole('heading', { name: 'Perfil' });
    await next();
    expect(await screen.findByRole('alert')).toHaveTextContent('El nombre o apodo es obligatorio');
    expect(backend.saves).toHaveLength(0);

    await userEvent.type(screen.getByLabelText('Nombre o apodo'), 'Tito');
    await userEvent.click(screen.getByRole('button', { name: 'Mañana' }));
    await next();
    expect(await screen.findByRole('heading', { name: 'Áreas' })).toBeInTheDocument();
    expect(backend.saves[0]).toMatchObject({ completedStep: 1, data: { profile: { nickname: 'Tito', preferredTimeSlots: ['morning'] } } });
  });

  it('exige un área, permite ordenar y añadir áreas propias', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    const backend = installFakeBackend({ data, onboardingStep: 1 });
    renderFlow();
    await screen.findByRole('heading', { name: 'Áreas' });
    await next();
    expect(await screen.findByRole('alert')).toHaveTextContent('Selecciona al menos un área');

    await userEvent.click(screen.getByRole('button', { name: 'Inglés' }));
    await userEvent.click(screen.getByRole('button', { name: 'Historia' }));
    await userEvent.click(screen.getByRole('button', { name: 'Subir Historia' }));
    const ranking = screen.getByRole('list', { name: 'Prioridades' });
    expect(within(ranking).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['1Historia', '2Inglés']);

    await userEvent.type(screen.getByLabelText('Añadir un área propia'), 'Filosofía');
    await userEvent.click(screen.getByRole('button', { name: /Añadir/ }));
    expect(await within(ranking).findByText('Filosofía')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Añadir un área propia'), 'inglés');
    await userEvent.click(screen.getByRole('button', { name: /Añadir/ }));
    expect(await screen.findByText(/Ya existe un dominio/)).toBeInTheDocument();

    await next();
    await screen.findByRole('heading', { name: 'Configuración' });
    const saved = backend.saves.at(-1)!;
    const ranks = Object.fromEntries(saved.data.domainConfigs.filter((c) => c.isSelected).map((c) => [c.domainId, c.priorityRank]));
    expect(ranks).toEqual({ history: 1, english: 2, filosofia: 3 });
  });

  it('guarda niveles CEFR desiguales por destreza y temas propios', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    data.domainConfigs[0] = { ...data.domainConfigs[0]!, isSelected: true, priorityRank: 1 };
    data.domainConfigs[1] = { ...data.domainConfigs[1]!, isSelected: true, priorityRank: 2 };
    const backend = installFakeBackend({ data, onboardingStep: 2 });
    renderFlow();
    await screen.findByRole('heading', { name: 'Configuración' });
    expect(screen.getByText(/marco de referencia orientativo, no como diagnóstico/)).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Nivel CEFR actual'), 'B1');
    await userEvent.selectOptions(screen.getByLabelText('Nivel CEFR objetivo'), 'C1');
    await userEvent.selectOptions(screen.getByLabelText('Nivel de Listening'), 'B2');
    await userEvent.selectOptions(screen.getByLabelText('Nivel de Speaking'), 'B1');

    const history = screen.getByLabelText('Historia');
    await userEvent.type(within(history).getByLabelText('Añadir un tema propio'), 'Imperio otomano');
    await userEvent.click(within(history).getByRole('button', { name: /Añadir/ }));
    expect(await within(history).findByRole('button', { name: 'Imperio otomano', pressed: true })).toBeInTheDocument();

    await next();
    await screen.findByRole('heading', { name: 'Formatos' });
    const goals = backend.saves.at(-1)!.data.goals;
    expect(goals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ skillKey: null, currentLevel: 'B1', targetLevel: 'C1' }),
        expect.objectContaining({ skillKey: 'listening', currentLevel: 'B2' }),
        expect.objectContaining({ skillKey: 'speaking', currentLevel: 'B1' }),
      ]),
    );
    expect(backend.saves.at(-1)!.data.domainConfigs[1]!.selectedOptions).toEqual([{ optionId: 100, importance: null }]);
  });

  it('solo ofrece duraciones permitidas y configura los tres tipos de sesión', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    data.domainConfigs[0] = { ...data.domainConfigs[0]!, isSelected: true, priorityRank: 1 };
    const backend = installFakeBackend({ data, onboardingStep: 3 });
    renderFlow();
    await screen.findByRole('heading', { name: 'Formatos' });
    const focus = screen.getByLabelText('Focus');
    const options = within(within(focus).getByLabelText('Duración por defecto')).getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(['15 min', '25 min', '45 min', '60 min']);
    const walk = screen.getByLabelText('Walk & Talk');
    expect(within(within(walk).getByLabelText('Duración por defecto')).getAllByRole('option')).toHaveLength(5);

    await userEvent.selectOptions(within(focus).getByLabelText('Duración por defecto'), '45');
    await userEvent.click(within(screen.getByLabelText('Vídeo')).getByRole('button', { name: 'YouTube' }));
    await userEvent.click(within(walk).getByRole('button', { name: 'Sáb' }));
    await next();
    await screen.findByRole('heading', { name: 'Tiempo' });
    const sessions = backend.saves.at(-1)!.data.sessions;
    expect(sessions[0]!.defaultMinutes).toBe(45);
    expect(sessions[1]!.sources).toEqual(['documentaries', 'youtube']);
    expect(sessions[2]!.preferredDays).toEqual([5]);
  });

  it('bloquea la sobreasignación y avisa si el presupuesto supera la disponibilidad', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    data.domainConfigs[0] = { ...data.domainConfigs[0]!, isSelected: true, priorityRank: 1, weeklyMinutes: 240 };
    const backend = installFakeBackend({ data, onboardingStep: 4 });
    renderFlow();
    await screen.findByRole('heading', { name: 'Tiempo' });
    const weekly = screen.getByLabelText('Presupuesto semanal (min)');
    await userEvent.clear(weekly);
    await userEvent.type(weekly, '180');
    await next();
    expect(await screen.findByRole('alert')).toHaveTextContent('sobran 60 min');
    const saves = backend.saves.length;

    await userEvent.clear(weekly);
    await userEvent.type(weekly, '300');
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('supera tu disponibilidad (150 min)');
    await next();
    expect(await screen.findByRole('heading', { name: 'Resumen' })).toBeInTheDocument();
    expect(backend.saves.length).toBe(saves + 1);
  });

  it('reanuda en el primer paso no completado', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    installFakeBackend({ data, onboardingStep: 3 });
    renderFlow();
    expect(await screen.findByRole('heading', { name: 'Formatos' })).toBeInTheDocument();
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('4. Formatos');
  });
});

describe('resumen y perfil', () => {
  it('termina el onboarding, persiste tras reiniciar y permite editar una sección', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    data.domainConfigs[0] = { ...data.domainConfigs[0]!, isSelected: true, priorityRank: 1, weeklyMinutes: 90 };
    data.goals = [{ domainId: 'english', skillKey: null, framework: 'cefr', currentLevel: 'B1', targetLevel: 'C1' }];
    const backend = installFakeBackend({ data, onboardingStep: 5 });
    const first = renderFlow();
    await screen.findByRole('heading', { name: 'Resumen' });
    expect(screen.getByTestId('english-levels')).toHaveTextContent('CEFR actual B1 → objetivo C1');
    await userEvent.click(screen.getByRole('button', { name: /Terminar/ }));
    expect(await screen.findByRole('heading', { name: 'Tu perfil de aprendizaje, Tito' })).toBeInTheDocument();
    expect(backend.saves.at(-1)).toMatchObject({ completedStep: 6, complete: true });

    // "Restart": a fresh render reads the persisted state.
    first.unmount();
    renderFlow();
    expect(await screen.findByRole('heading', { name: 'Tu perfil de aprendizaje, Tito' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Pasos del onboarding' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Editar tiempo y presupuesto' }));
    const sat = screen.getByRole('checkbox', { name: 'Sábado' });
    await userEvent.click(sat);
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(await screen.findByRole('heading', { name: 'Tu perfil de aprendizaje, Tito' })).toBeInTheDocument();
    expect(screen.getByLabelText('Tiempo y presupuesto')).toHaveTextContent('Disponibilidad: 180 min/semana');
    expect(backend.profile.data.availability[5]).toEqual({ dayOfWeek: 5, isStudyDay: true, availableMinutes: 30 });
  });
});

describe('niveles de inglés y errores', () => {
  it('avisa en el paso de configuración si el objetivo CEFR es inferior al actual', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    data.domainConfigs[0] = { ...data.domainConfigs[0]!, isSelected: true, priorityRank: 1 };
    installFakeBackend({ data, onboardingStep: 2 });
    renderFlow();
    await screen.findByRole('heading', { name: 'Configuración' });
    await userEvent.selectOptions(screen.getByLabelText('Nivel CEFR actual'), 'C1');
    await userEvent.selectOptions(screen.getByLabelText('Nivel CEFR objetivo'), 'B2');
    expect(screen.getByRole('status')).toHaveTextContent('inferior a tu nivel actual');
  });

  it('edita el nivel de inglés desde el resumen y muestra niveles por destreza', async () => {
    const data = defaultData();
    data.profile.nickname = 'Tito';
    data.domainConfigs[0] = { ...data.domainConfigs[0]!, isSelected: true, priorityRank: 1 };
    data.goals = [
      { domainId: 'english', skillKey: null, framework: 'cefr', currentLevel: 'B1', targetLevel: 'C1' },
      { domainId: 'english', skillKey: 'listening', framework: 'cefr', currentLevel: 'B2', targetLevel: null },
      { domainId: 'english', skillKey: 'speaking', framework: 'cefr', currentLevel: 'B1', targetLevel: null },
    ];
    const backend = installFakeBackend({ data, onboardingStep: 6, onboardingCompletedAt: '2026-12-10T10:00:00.000Z' });
    renderFlow();
    const levels = await screen.findByTestId('english-levels');
    expect(levels).toHaveTextContent('CEFR actual B1 → objetivo C1 · Listening B2, Speaking B1');

    await userEvent.click(screen.getByRole('button', { name: 'Editar configuración por área' }));
    await userEvent.selectOptions(screen.getByLabelText('Nivel CEFR actual'), 'B2');
    await userEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(await screen.findByTestId('english-levels')).toHaveTextContent('CEFR actual B2 → objetivo C1');
    expect(backend.saves.at(-1)).toMatchObject({ completedStep: 6, complete: true });
  });

  it('muestra el error del backend si no se puede cargar el perfil', async () => {
    mockIPC((cmd) => {
      if (cmd === 'get_learning_profile') {
        throw { kind: 'db', message: 'No se pudo abrir o actualizar la base de datos: disco lleno' };
      }
      return undefined;
    });
    renderFlow();
    expect(await screen.findByRole('alert')).toHaveTextContent('disco lleno');
  });
});
