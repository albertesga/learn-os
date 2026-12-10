import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import type { PromptInput, RetrievalPrompt } from '@/lib/ipc/retrieval';
import { fakePrompt } from '@/test/fakePrompts';
import { PromptsPanel } from './PromptsPanel';

afterEach(() => clearMocks());

function setup(initial: RetrievalPrompt[]) {
  let prompts = [...initial];
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    if (cmd === 'list_retrieval_prompts') return prompts;
    if (cmd === 'create_retrieval_prompt') {
      const input = (args as { input: PromptInput }).input;
      const p = fakePrompt({ id: 100, templateKey: null, origin: 'user', userEdited: true, ...input, scheduler: input.scheduler ?? 'fsrs' });
      prompts = [...prompts, p];
      return p;
    }
    if (cmd === 'archive_retrieval_prompt') {
      prompts = prompts.filter((p) => p.id !== (args as { id: number }).id);
      return null;
    }
    return null;
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PromptsPanel itemId={1} />
    </QueryClientProvider>,
  );
  return calls;
}

const sample = () => [
  fakePrompt({ id: 1 }),
  fakePrompt({ id: 2, templateKey: 'en_form', knowledgeState: 'form_recall', questionType: 'reverse_recall', prompt: '¿Cómo se dice «llegar a fin de mes» en inglés?' }),
  fakePrompt({ id: 3, templateKey: 'en_spoken', knowledgeState: 'spoken_production', questionType: 'example_creation', scheduler: 'skill', prompt: 'Úsala en una frase oral original' }),
  fakePrompt({ id: 4, templateKey: null, legacyQuestionId: 7, origin: 'question', prompt: '¿Cuándo se usa?' }),
];

describe('preguntas de la tarjeta', () => {
  it('agrupa por estado de conocimiento sin mezclar reconocer con producir', async () => {
    setup(sample());
    const meaning = await screen.findByRole('region', { name: 'Recuerdo de significado' });
    expect(within(meaning).getByText('¿Qué significa «to make ends meet»?')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Recuerdo de forma' })).toBeInTheDocument();
    const spoken = screen.getByRole('region', { name: 'Producción oral' });
    expect(within(spoken).getByText('Práctica de habilidades')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Reconocimiento' })).not.toBeInTheDocument();
  });

  it('la pregunta propia de la tarjeta no se archiva desde aquí', async () => {
    setup(sample());
    const own = (await screen.findByText('¿Cuándo se usa?')).closest('li')!;
    expect(within(own).queryByRole('button', { name: 'Archivar' })).not.toBeInTheDocument();
    expect(within(own).getByText(/edítala en el editor de la tarjeta/)).toBeInTheDocument();
  });

  it('archiva una pregunta generada', async () => {
    const calls = setup(sample());
    const li = (await screen.findByText('Úsala en una frase oral original')).closest('li')!;
    await userEvent.click(within(li).getByRole('button', { name: 'Archivar' }));
    await screen.findByRole('region', { name: 'Recuerdo de forma' });
    expect(calls.some((c) => c.cmd === 'archive_retrieval_prompt' && c.args.id === 3)).toBe(true);
    expect(screen.queryByText('Úsala en una frase oral original')).not.toBeInTheDocument();
  });

  it('no ofrece FSRS para producción y aplicación', async () => {
    setup(sample());
    await userEvent.click(await screen.findByRole('button', { name: 'Añadir pregunta' }));
    const scheduler = screen.getByLabelText('Programación');
    expect(within(scheduler).getByRole('option', { name: /FSRS/ })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Estado de conocimiento'), 'spoken_production');
    expect(within(screen.getByLabelText('Programación')).queryByRole('option', { name: /FSRS/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Programación')).toHaveValue('skill');
    await userEvent.selectOptions(screen.getByLabelText('Estado de conocimiento'), 'recognition');
    expect(screen.getByLabelText('Programación')).toHaveValue('skill'); // conserva la elección permitida
    await userEvent.selectOptions(screen.getByLabelText('Programación'), 'fsrs');
    await userEvent.selectOptions(screen.getByLabelText('Estado de conocimiento'), 'delayed_application');
    expect(screen.getByLabelText('Programación')).toHaveValue('none');
  });

  it('crea una pregunta propia con su estado y tipo', async () => {
    const calls = setup([]);
    expect(await screen.findByText(/aún no tiene preguntas/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Añadir pregunta' }));
    await userEvent.type(screen.getByLabelText('Enunciado'), '¿En qué situación la usaría con mi jefe?');
    await userEvent.click(screen.getByRole('button', { name: 'Añadir pregunta', hidden: false }));
    const sent = calls.find((c) => c.cmd === 'create_retrieval_prompt')!.args;
    expect(sent).toMatchObject({
      itemId: 1,
      input: { knowledgeState: 'contextual_use', questionType: 'short_answer', prompt: '¿En qué situación la usaría con mi jefe?', scheduler: 'fsrs' },
    });
    expect(await screen.findByRole('region', { name: 'Uso en contexto' })).toBeInTheDocument();
  });
});
