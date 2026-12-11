import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeCalendar, fakeItem } from '@/test/fakeCalendar';
import { getCalendar, moveCalendarEntry } from './calendar';

afterEach(() => clearMocks());

describe('calendar IPC', () => {
  it('valida el calendario y envía el desfase horario', async () => {
    let sent: Record<string, unknown> = {};
    mockIPC((_c, args) => {
      sent = args as Record<string, unknown>;
      return fakeCalendar([fakeItem({ kind: 'walk_talk', launchable: false })]);
    });
    const c = await getCalendar('2026-12-07', '2026-12-13');
    expect(c.items[0]?.launchable).toBe(false);
    expect(sent).toMatchObject({ from: '2026-12-07', to: '2026-12-13' });
    expect(typeof sent.utcOffsetMinutes).toBe('number');
  });

  it('rechaza una respuesta con forma inesperada', async () => {
    mockIPC(() => ({ items: 'no' }));
    await expect(getCalendar('2026-12-07', '2026-12-13')).rejects.toMatchObject({ kind: 'internal' });
  });

  it('reprogramar sin fecha envía null (siguiente día de estudio)', async () => {
    let sent: unknown;
    mockIPC((_c, args) => {
      sent = args;
      return '2026-12-11';
    });
    expect(await moveCalendarEntry(1, null)).toBe('2026-12-11');
    expect(sent).toMatchObject({ id: 1, toOn: null });
  });
});
