import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeGraph } from '@/test/fakeGraph';
import { createGraphLink, getGraph, RELATION_TYPES } from './graph';

afterEach(() => clearMocks());

describe('graph IPC', () => {
  it('valida el grafo recibido', async () => {
    mockIPC(() => fakeGraph());
    const g = await getGraph({ crossDomainOnly: true });
    expect(g.edges.filter((e) => e.crossDomain)).toHaveLength(1);
  });

  it('rechaza un tipo de relación que no existe', async () => {
    const bad = fakeGraph();
    (bad.edges[0] as { relationType: string }).relationType = 'similar_to';
    mockIPC(() => bad);
    await expect(getGraph()).rejects.toMatchObject({ kind: 'internal' });
  });

  it('hay exactamente los diez tipos pedidos', () => {
    expect(RELATION_TYPES).toHaveLength(10);
  });

  it('envía la relación con su explicación', async () => {
    let sent: unknown;
    mockIPC((_c, args) => {
      sent = args;
      return 7;
    });
    await createGraphLink({ from: { kind: 'card', id: 1 }, to: { kind: 'card', id: 2 }, relationType: 'caused_by', explanation: 'x' });
    expect(sent).toMatchObject({ input: { relationType: 'caused_by', explanation: 'x' } });
  });
});
