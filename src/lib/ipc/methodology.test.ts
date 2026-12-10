import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { englishRegistry } from '@/test/fakeRegistry';
import { getMethodologyRegistry, listEvidenceReferences } from './methodology';

afterEach(() => clearMocks());

describe('methodology IPC', () => {
  it('pide el registro de un dominio y lo valida', async () => {
    const calls: unknown[] = [];
    mockIPC((cmd, args) => {
      calls.push({ cmd, args });
      return englishRegistry();
    });
    const r = await getMethodologyRegistry('english');
    expect(r.methods[0]!.evidenceStrength).toBe('strong');
    expect(calls[0]).toMatchObject({ cmd: 'get_methodology_registry', args: { domainId: 'english' } });
  });

  it('rechaza una fuerza de evidencia desconocida', async () => {
    const bad = englishRegistry();
    (bad.methods[0] as { evidenceStrength: string }).evidenceStrength = 'very_strong';
    mockIPC(() => bad);
    await expect(getMethodologyRegistry('english')).rejects.toMatchObject({ kind: 'internal' });
  });

  it('lista referencias con su estado de verificación', async () => {
    mockIPC(() => englishRegistry().references);
    const refs = await listEvidenceReferences();
    expect(refs.map((r) => r.verification)).toEqual(['verified', 'metadata_only']);
  });
});
