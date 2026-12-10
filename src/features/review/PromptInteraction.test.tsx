import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { RetrievalPrompt } from '@/lib/ipc/retrieval';
import { fakePrompt } from '@/test/fakePrompts';
import { PromptInteraction, type RevealInfo } from './PromptInteraction';

function Harness({ prompt, onReveal }: { prompt: RetrievalPrompt; onReveal: (i: RevealInfo) => void }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <PromptInteraction
      prompt={prompt}
      revealed={revealed}
      onReveal={(i) => {
        setRevealed(true);
        onReveal(i);
      }}
    />
  );
}

describe('interacción por tipo de pregunta', () => {
  it('huecos: muestra la frase con el hueco y propone Otra vez si falla', async () => {
    const onReveal = vi.fn();
    render(<Harness onReveal={onReveal} prompt={fakePrompt({ questionType: 'cloze', knowledgeState: 'contextual_use', prompt: 'Completa la frase: I work two jobs ____.', answer: 'to make ends meet', context: { sentence: 'I work two jobs ____.' } })} />);
    expect(screen.getByText('I work two jobs ____.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Palabra que falta'), 'make end meets');
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onReveal).toHaveBeenCalledWith({ answerText: 'make end meets', suggestedRating: 1 });
    expect(screen.getByText('No coincide')).toBeInTheDocument();
    expect(screen.getByText(/to make ends meet/)).toBeInTheDocument();
  });

  it('huecos: acepta mayúsculas y espacios distintos', async () => {
    const onReveal = vi.fn();
    render(<Harness onReveal={onReveal} prompt={fakePrompt({ questionType: 'cloze', answer: 'to make ends meet', context: { sentence: 'x ____.' } })} />);
    await userEvent.type(screen.getByLabelText('Palabra que falta'), '  To  make ends MEET ');
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onReveal.mock.calls[0]?.[0].suggestedRating).toBe(3);
  });

  it('opción múltiple: exige elegir y corrige', async () => {
    const onReveal = vi.fn();
    render(<Harness onReveal={onReveal} prompt={fakePrompt({ questionType: 'multiple_choice', knowledgeState: 'recognition', answer: 'pan comido', options: ['romper el hielo', 'pan comido', 'irse de la lengua'] })} />);
    expect(screen.getByRole('button', { name: 'Comprobar' })).toBeDisabled();
    await userEvent.click(screen.getByLabelText('pan comido'));
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onReveal).toHaveBeenCalledWith({ answerText: 'pan comido', suggestedRating: 3 });
    expect(screen.getByText('Correcto')).toBeInTheDocument();
  });

  it('cronología: ordena y compara con el orden correcto', async () => {
    const onReveal = vi.fn();
    const items = [
      { id: 1, title: 'Cruce del Rubicón', date: '49 a.C.' },
      { id: 2, title: 'Idus de marzo', date: '44 a.C.' },
      { id: 3, title: 'Batalla de Accio', date: '31 a.C.' },
    ];
    render(<Harness onReveal={onReveal} prompt={fakePrompt({ id: 5, questionType: 'timeline_reconstruction', knowledgeState: 'contextual_use', prompt: 'Ordena cronológicamente estos hechos', answer: 'x', context: { items } })} />);
    const list = screen.getByRole('list', { name: 'Hechos por ordenar' });
    expect(list.querySelectorAll('li')).toHaveLength(3);
    // Nunca empieza ya resuelta.
    const start = [...list.querySelectorAll('li span.flex-1')].map((s) => s.textContent);
    expect(start).not.toEqual(items.map((i) => i.title));
    // Lo ordenamos moviendo hasta que coincida.
    for (let guard = 0; guard < 10; guard++) {
      const titles = [...screen.getByRole('list', { name: 'Hechos por ordenar' }).querySelectorAll('li span.flex-1')].map((s) => s.textContent);
      const wrong = titles.findIndex((t, i) => t !== items[i]!.title);
      if (wrong === -1) break;
      await userEvent.click(screen.getByRole('button', { name: `Subir ${items[wrong]!.title}` }));
    }
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onReveal.mock.calls[0]?.[0].suggestedRating).toBe(3);
    expect(screen.getByText('Correcto')).toBeInTheDocument();
  });

  it('argumento: pide tesis, razones y garantía y no propone valoración', async () => {
    const onReveal = vi.fn();
    render(<Harness onReveal={onReveal} prompt={fakePrompt({ questionType: 'argument_reconstruction', knowledgeState: 'contextual_use', answer: 'Tesis X' })} />);
    await userEvent.type(screen.getByLabelText('Tesis'), 'Hay que ahorrar');
    await userEvent.type(screen.getByLabelText('Garantía'), 'El futuro importa');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar respuesta' }));
    expect(onReveal).toHaveBeenCalledWith({ answerText: 'Tesis: Hay que ahorrar\nGarantía: El futuro importa', suggestedRating: null });
  });

  it('recuerdo libre: el intento es opcional y la respuesta se muestra después', async () => {
    const onReveal = vi.fn();
    render(<Harness onReveal={onReveal} prompt={fakePrompt({ questionType: 'short_answer' })} />);
    expect(screen.queryByText('llegar a fin de mes')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar respuesta' }));
    expect(onReveal).toHaveBeenCalledWith({ answerText: '', suggestedRating: null });
    expect(screen.getByText(/llegar a fin de mes/)).toBeInTheDocument();
  });
});
