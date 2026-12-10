import type { Capture, CaptureInput } from '@/lib/ipc/capture';
import { emptyItem, type ItemDetail, type ItemInput } from '@/lib/ipc/knowledge';
import { NOT_HANDLED } from './fakeBackend';
import type { KnowledgeExtra } from './fakeKnowledge';
import { installSourcesBackend, type sourcesHandler } from './fakeSources';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
const normUrl = (u: string) => u.trim().toLowerCase().replace('://www.', '://').replace(/\/+$/, '');

/** In-memory stand-in for the capture/inbox commands (simplified rules, enough for UI tests). */
export function captureHandler(src: ReturnType<typeof sourcesHandler>) {
  const captures = new Map<number, Capture>();
  const links: { captureId: number; itemId: number; title: string; domainId: string }[] = [];
  let next = 900;
  let clock = 0;

  const get = (id: unknown) => {
    const c = captures.get(Number(id));
    if (!c) throw { kind: 'notFound', message: 'La captura no existe' };
    return c;
  };
  const missing = (c: Capture) =>
    [!c.domainId && 'domain', !c.sourceId && !c.sourceNote && !c.url && 'source', !c.title && 'title'].filter(Boolean) as Capture['missing'];
  const save = (c: Capture) => {
    c.missing = missing(c);
    c.cardCount = links.filter((l) => l.captureId === c.id).length;
    c.sourceTitle = c.sourceId ? (src.sources.get(c.sourceId)?.source.title ?? null) : null;
    captures.set(c.id, c);
    return structuredClone(c);
  };
  const apply = (c: Capture, i: CaptureInput) => {
    if (!i.content.trim()) throw { kind: 'validation', message: 'Escribe el contenido de la captura', issues: [{ path: 'content', message: 'Escribe el contenido de la captura' }] };
    const secs = i.timestamp ? i.timestamp.split(':').map(Number).reduce((a, b) => a * 60 + b, 0) : null;
    Object.assign(c, { ...i, timestampSeconds: secs, timestampDisplay: i.timestamp || null, examples: [...i.examples], updatedAt: `t${clock++}` });
  };
  const open = (c: Capture) => c.status === 'pending' || c.status === 'postponed';
  const groups = () => {
    const list = [...captures.values()].filter(open);
    const out: number[][] = [];
    const seen = new Set<number>();
    for (const a of list) {
      if (seen.has(a.id)) continue;
      const g = list.filter(
        (b) =>
          b.id === a.id ||
          norm(b.content) === norm(a.content) ||
          (a.title && norm(b.title) === norm(a.title)) ||
          (a.url && normUrl(b.url) === normUrl(a.url)),
      );
      if (g.length > 1) {
        g.forEach((x) => seen.add(x.id));
        out.push(g.map((x) => x.id).sort((x, y) => x - y));
      }
    }
    return out;
  };
  const detail = (id: number) => {
    const c = get(id);
    const suggested = { vocabulary: 'english', historical_event: 'history', rhetorical_technique: 'rhetoric', humor_observation: 'humor' } as Record<string, string>;
    return {
      capture: save(c),
      cards: links.filter((l) => l.captureId === id).map((l) => ({ itemId: l.itemId, title: l.title, domainId: l.domainId, createdAt: '2026-12-10' })),
      duplicateIds: (groups().find((g) => g.includes(id)) ?? []).filter((x) => x !== id),
      suggestedDomainId: c.domainId ?? suggested[c.kind] ?? null,
    };
  };
  const inView = (c: Capture, view: string) =>
    view === 'pending' ? c.status === 'pending' : view === 'archived' ? c.status === 'archived' || c.status === 'merged' : c.status === view;
  const counts = () => {
    const all = [...captures.values()];
    return {
      pending: all.filter((c) => inView(c, 'pending')).length,
      postponed: all.filter((c) => inView(c, 'postponed')).length,
      processed: all.filter((c) => inView(c, 'processed')).length,
      archived: all.filter((c) => inView(c, 'archived')).length,
    };
  };

  const handler: KnowledgeExtra = (cmd, args, core) => {
    switch (cmd) {
      case 'create_capture': {
        const id = next++;
        const c = { id, uid: `c${id}`, status: 'pending', postponedUntil: null, mergedIntoId: null, createdAt: `2026-12-10T10:00:${String(id % 60).padStart(2, '0')}Z` } as Capture;
        apply(c, args.input as CaptureInput);
        return save(c);
      }
      case 'update_capture': {
        const c = get(args.id);
        apply(c, args.input as CaptureInput);
        return save(c);
      }
      case 'list_captures':
        return {
          items: [...captures.values()].filter((c) => inView(c, String(args.view))).sort((a, b) => b.id - a.id).map(save),
          counts: counts(),
        };
      case 'get_capture':
        return detail(Number(args.id));
      case 'postpone_capture': {
        const c = get(args.id);
        Object.assign(c, { status: 'postponed', postponedUntil: args.until ?? null, updatedAt: `t${clock++}` });
        return save(c);
      }
      case 'reactivate_capture':
      case 'set_capture_archived': {
        const c = get(args.id);
        const archived = cmd === 'set_capture_archived' && args.archived;
        Object.assign(c, { status: archived ? 'archived' : c.cardCount ? 'processed' : 'pending', postponedUntil: null, updatedAt: `t${clock++}` });
        return save(c);
      }
      case 'delete_capture': {
        const c = get(args.id);
        if (links.some((l) => l.captureId === c.id))
          throw { kind: 'validation', message: 'Esta captura generó tarjetas: archívala para conservar su procedencia' };
        captures.delete(c.id);
        return null;
      }
      case 'create_source_from_capture': {
        const c = get(args.id);
        const kind = c.kind === 'video_reference' ? 'video' : c.kind === 'book_reference' ? 'book' : 'other';
        const d = src.handler('create_learning_source', {
          input: { kind, title: c.title || c.url || c.content, author: '', url: c.url, publisher: '', publishedOn: '', reliabilityNotes: '', mediaKind: '', summary: '', mainConcepts: [], personalNotes: '' },
        }, core) as { source: { id: number } };
        if (c.timestampSeconds != null && kind === 'video')
          src.handler('add_video_timestamp', { sourceId: d.source.id, input: { at: String(c.timestampSeconds), label: '', notes: '' } }, core);
        Object.assign(c, { sourceId: d.source.id, updatedAt: `t${clock++}` });
        return detail(c.id);
      }
      case 'list_capture_duplicates':
        return groups();
      case 'merge_captures': {
        const t = get(args.targetId);
        for (const id of args.otherIds as number[]) {
          const o = get(id);
          t.notes = [t.notes, `— Fusionado: ${o.content}`].filter(Boolean).join('\n\n');
          t.examples = [...t.examples, ...o.examples];
          Object.assign(o, { status: 'merged', mergedIntoId: t.id });
        }
        t.updatedAt = `t${clock++}`;
        return detail(t.id);
      }
      case 'prepare_card_from_capture': {
        const c = get(args.id);
        const domainId = (args.domainId as string | null) ?? c.domainId;
        if (!domainId) throw { kind: 'validation', message: 'Elige un dominio para la tarjeta' };
        const input: ItemInput = {
          ...emptyItem(domainId, 0),
          title: c.title || c.content.split('\n')[0]!,
          domainId,
          cardTypeId: c.kind === 'vocabulary' ? 1 : c.kind === 'historical_event' ? 2 : 4,
          notes: [c.content, c.notes].filter(Boolean).join('\n\n'),
          examples: c.examples.map((text) => ({ id: null, kind: 'example' as const, text, translation: '' })),
          citations: c.sourceId
            ? [{ id: null, sourceId: c.sourceId, newSource: null, page: '', timestampSeconds: c.timestampSeconds, excerpt: '', capturedAt: null, notes: '' }]
            : [],
        };
        return input;
      }
      case 'get_knowledge_item': {
        const item = core(cmd, args) as ItemDetail;
        const l = links.find((x) => x.itemId === item.id);
        return l ? { ...item, capturedFrom: { captureId: l.captureId, createdAt: '2026-12-10T10:00:00Z' } } : item;
      }
      case 'create_knowledge_item_from_capture': {
        const c = get(args.captureId);
        const item = core('create_knowledge_item', { input: args.input }) as ItemDetail;
        links.push({ captureId: c.id, itemId: item.id, title: item.content.title, domainId: item.content.domainId });
        if (open(c)) c.status = 'processed';
        c.updatedAt = `t${clock++}`;
        save(c);
        return { ...item, capturedFrom: { captureId: c.id, createdAt: '2026-12-10T10:00:00Z' } };
      }
      default:
        return NOT_HANDLED;
    }
  };
  return { handler, captures, links };
}

export function installCaptureBackend() {
  let cap: ReturnType<typeof captureHandler> | null = null;
  const backend = installSourcesBackend((cmd, args, core) => (cap ? cap.handler(cmd, args, core) : NOT_HANDLED));
  cap = captureHandler(backend.src);
  return { ...backend, cap };
}
