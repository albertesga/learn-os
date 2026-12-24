import { afterEach, describe, expect, it, vi } from 'vitest';
import { installVoice } from '@/test/fakeVoice';
import { pickVoice, speak } from './speech';

const voice = (v: Partial<SpeechSynthesisVoice>) => ({ localService: true, default: false, voiceURI: v.name, ...v }) as SpeechSynthesisVoice;

afterEach(() => vi.unstubAllGlobals());

describe('voz del sistema', () => {
  it('solo usa voces inglesas instaladas en el equipo', () => {
    expect(pickVoice([])).toBeNull();
    expect(pickVoice([voice({ name: 'Mónica', lang: 'es-ES' })])).toBeNull();
    expect(pickVoice([voice({ name: 'Nube', lang: 'en-US', localService: false })])).toBeNull();
    expect(pickVoice([voice({ name: 'Nube', lang: 'en-US', localService: false }), voice({ name: 'Daniel', lang: 'en-GB' })])?.name).toBe('Daniel');
  });

  it('prefiere el inglés estadounidense por defecto y acepta otras variantes', () => {
    const au = voice({ name: 'Karen', lang: 'en_AU' });
    expect(pickVoice([au])?.name).toBe('Karen');
    expect(pickVoice([au, voice({ name: 'Daniel', lang: 'en-GB' }), voice({ name: 'Samantha', lang: 'en-US', default: true })])?.name).toBe('Samantha');
  });

  it('sin voz no dice nada y no falla', () => {
    const said = installVoice([]);
    speak('hello');
    expect(said).toEqual([]);
  });

  it('con voz lee el texto', () => {
    const said = installVoice();
    speak('hello');
    expect(said).toEqual(['hello']);
  });
});
