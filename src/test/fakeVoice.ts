import { vi } from 'vitest';

/** Gives jsdom a speech engine with the voices of the test. Returns what was said. */
export function installVoice(voices: Partial<SpeechSynthesisVoice>[] = [{ lang: 'en-US', localService: true, default: true, voiceURI: 'Samantha', name: 'Samantha' }]) {
  const said: string[] = [];
  vi.stubGlobal('SpeechSynthesisUtterance', class { rate = 1; constructor(public text: string) {} });
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => voices,
    speak: (u: { text: string; rate: number }) => said.push(u.rate < 0.8 ? `${u.text} (despacio)` : u.text),
    cancel: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  return said;
}
