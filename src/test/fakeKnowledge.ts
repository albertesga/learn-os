import type {
  CardType,
  ItemDetail,
  ItemInput,
  KnowledgeStatus,
  StatusOption,
  VersionMeta,
} from '@/lib/ipc/knowledge';
import { emptyItem, STATUS_LABELS, STATUSES } from '@/lib/ipc/knowledge';
import type { ImportPreview } from '@/lib/ipc/import';
import { installFakeBackend, NOT_HANDLED } from './fakeBackend';

export function fixtureCardTypes(): CardType[] {
  return [
    {
      id: 1,
      domainId: 'english',
      key: 'idiom',
      label: 'Idiom',
      isBuiltin: true,
      archived: false,
      fields: [
        { key: 'spanish_meaning', label: 'Significado en español', kind: 'text' },
        { key: 'register', label: 'Registro / formalidad', kind: 'choice', options: ['formal', 'informal'] },
        { key: 'collocations', label: 'Colocaciones', kind: 'list' },
      ],
    },
    {
      id: 2,
      domainId: 'history',
      key: 'event',
      label: 'Acontecimiento',
      isBuiltin: true,
      archived: false,
      fields: [{ key: 'date', label: 'Fecha o rango', kind: 'historical_date' }],
    },
    { id: 3, domainId: 'rhetoric', key: 'fallacy', label: 'Falacia', isBuiltin: true, archived: false, fields: [] },
    { id: 4, domainId: null, key: 'note', label: 'Nota', isBuiltin: true, archived: false, fields: [] },
  ];
}

interface Stored {
  detail: ItemDetail;
  versions: { meta: VersionMeta; content: ItemInput; importRecordId?: number }[];
  history: { id: number; fromStatus: string | null; toStatus: string; reason: string; createdAt: string }[];
}

/** Evidence rules mirrored in a simplified way, enough to drive the UI in tests. */
function options(d: ItemDetail): StatusOption[] {
  const retrievals = d.evidence.filter((e) => e.kind === 'retrieval' && e.outcome === 'success').length;
  const missing: Record<KnowledgeStatus, string[]> = {
    captured: [],
    needs_organization: [],
    understanding: d.content.ownExplanation.trim() ? [] : ['Escribe la explicación con tus palabras'],
    practiced: d.evidence.some((e) => e.kind === 'practice') ? [] : ['Registra al menos una práctica'],
    retrieved: retrievals ? [] : ['Registra al menos una recuperación de memoria acertada'],
    applied: d.applications.length ? [] : ['Registra al menos una aplicación'],
    consolidating: retrievals >= 2 ? [] : ['Recuperaciones acertadas en 2 días distintos (tienes 0)'],
    consolidated: ['Recuperaciones acertadas en 3 días distintos (tienes 0)', 'Registra al menos una aplicación'],
  };
  return STATUSES.map((s) => ({ status: s, label: STATUS_LABELS[s], allowed: missing[s].length === 0, missing: missing[s] }));
}

export type KnowledgeExtra = (
  cmd: string,
  args: Record<string, unknown>,
  core: (cmd: string, args: Record<string, unknown>) => unknown,
) => unknown;

export function installKnowledgeBackend(extra?: KnowledgeExtra) {
  const types = fixtureCardTypes();
  const items = new Map<number, Stored>();
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  let nextId = 1;
  let nextRow = 1000;
  const now = '2026-12-10T10:00:00.000Z';
  const imports: { nextPreview: ImportPreview | null; records: Map<number, unknown> } = { nextPreview: null, records: new Map() };

  const refresh = (s: Stored) => {
    s.detail.statusOptions = options(s.detail);
    return structuredClone(s.detail);
  };
  const get = (id: unknown) => {
    const s = items.get(Number(id));
    if (!s) throw { kind: 'notFound', message: 'La tarjeta no existe' };
    return s;
  };
  const withIds = (input: ItemInput): ItemInput => ({
    ...input,
    examples: input.examples.map((e) => ({ ...e, id: e.id ?? nextRow++ })),
    questions: input.questions.map((q) => ({ ...q, id: q.id ?? nextRow++ })),
    citations: input.citations.map((c) => ({ ...c, id: c.id ?? nextRow++, newSource: null, sourceId: c.sourceId ?? nextRow++ })),
  });
  const citationsOf = (input: ItemInput, prev: ItemDetail['citations'], raw: ItemInput) =>
    input.citations.map((c, i) => {
      const old = prev.find((p) => p.id === c.id);
      if (old) return old;
      const src = raw.citations[i]?.newSource;
      return {
        id: c.id!,
        source: { id: c.sourceId!, kind: src?.kind ?? 'other', title: src?.title ?? 'Fuente', author: src?.author ?? '', url: src?.url ?? '', publisher: '', publishedOn: '', reliabilityNotes: '', createdAt: now },
        page: c.page,
        timestampSeconds: c.timestampSeconds ?? null,
        excerpt: c.excerpt,
        capturedAt: c.capturedAt ?? null,
        notes: c.notes,
        createdAt: now,
        removedAt: null,
      };
    });
  const validate = (input: ItemInput) => {
    if (!input.title.trim()) throw { kind: 'validation', message: 'El título es obligatorio', issues: [{ path: 'title', message: 'El título es obligatorio' }] };
    if (!types.some((t) => t.id === input.cardTypeId))
      throw { kind: 'validation', message: 'El tipo de tarjeta no existe', issues: [{ path: 'cardTypeId', message: 'El tipo de tarjeta no existe' }] };
  };

  const topics: { id: number; parentId: number | null; name: string; domainId: string | null; description: string; archived: boolean; itemCount: number }[] = [];
  const collections: typeof topics = [];
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const summary = (d: ItemDetail) => ({
    id: d.id,
    uid: d.uid,
    title: d.content.title,
    shortDefinition: d.content.shortDefinition,
    domainId: d.content.domainId,
    cardTypeId: d.cardType.id,
    cardTypeLabel: d.cardType.label,
    status: d.status,
    isFavorite: d.isFavorite,
    nextReviewAt: d.content.nextReviewAt ?? null,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    archivedAt: d.archivedAt,
  });
  const tagList = () => {
    const counts = new Map<string, number>();
    for (const s of items.values()) for (const t of s.detail.content.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort().map(([name, itemCount], i) => ({ id: i + 1, name, itemCount }));
  };
  const counted = (list: typeof topics, key: 'topicIds' | 'collectionIds') =>
    list.map((n) => ({ ...n, itemCount: [...items.values()].filter((s) => s.detail.content[key].includes(n.id)).length }));

  const handler = (cmd: string, args: Record<string, unknown>): unknown => {
    calls.push({ cmd, args: structuredClone(args) });
    if (extra) {
      const handled = extra(cmd, args, core);
      if (handled !== NOT_HANDLED) return handled;
    }
    return core(cmd, args);
  };
  const core = (cmd: string, args: Record<string, unknown>): unknown => {
    switch (cmd) {
      case 'list_card_types': {
        const d = args.domainId as string | null;
        return types.filter((t) => d === null || t.domainId === null || t.domainId === d);
      }
      case 'create_card_type': {
        const input = args.input as { domainId: string | null; label: string; fields: CardType['fields'] };
        const t: CardType = {
          id: nextRow++,
          domainId: input.domainId,
          key: input.label.toLowerCase(),
          label: input.label,
          fields: input.fields.map((f, i) => ({ ...f, key: f.key || `field_${i}` })),
          isBuiltin: false,
          archived: false,
        };
        types.push(t);
        return t;
      }
      case 'list_sources':
        return [];
      case 'search_knowledge': {
        const q = args.query as { text?: string; domainIds?: string[]; statuses?: string[]; tags?: string[]; topicId?: number | null; favoritesOnly?: boolean };
        const text = q.text ? norm(q.text) : '';
        const hits = [...items.values()]
          .map((s) => s.detail)
          .filter((d) => !d.archivedAt)
          .filter((d) => !q.domainIds?.length || q.domainIds.includes(d.content.domainId))
          .filter((d) => !q.statuses?.length || q.statuses.includes(d.status))
          .filter((d) => (q.tags ?? []).every((t) => d.content.tags.map(norm).includes(norm(t))))
          .filter((d) => !q.topicId || d.content.topicIds.includes(q.topicId))
          .filter((d) => !q.favoritesOnly || d.isFavorite)
          .map((d) => {
            if (!text) return { ...summary(d), snippet: null };
            if (norm(d.content.title).includes(text)) return { ...summary(d), snippet: `\u0002${d.content.title}\u0003` };
            const ex = d.content.examples.find((e) => norm(e.text).includes(text));
            if (!ex) return null;
            const at = norm(ex.text).indexOf(text);
            const snippet = `${ex.text.slice(0, at)}\u0002${ex.text.slice(at, at + text.length)}\u0003${ex.text.slice(at + text.length)}`;
            return { ...summary(d), snippet };
          })
          .filter((h) => h !== null)
          .reverse();
        return { total: hits.length, items: hits };
      }
      case 'list_recent_items':
        return [...items.values()].map((s) => summary(s.detail)).reverse();
      case 'list_library_areas': {
        const all = [...items.values()].map((s) => s.detail).filter((d) => !d.archivedAt);
        return [
          { domainId: 'english', name: 'Inglés' },
          { domainId: 'history', name: 'Historia' },
        ]
          .map((a) => ({ ...a, total: all.filter((d) => d.content.domainId === a.domainId).length, remembered: 0, inProgress: 0 }))
          .filter((a) => a.total > 0);
      }
      case 'list_topics':
        return counted(topics.filter((t) => !t.archived), 'topicIds');
      case 'list_collections':
        return counted(collections.filter((t) => !t.archived), 'collectionIds');
      case 'create_topic':
      case 'create_collection': {
        const input = args.input as { name: string; parentId?: number | null; domainId?: string | null };
        const list = cmd === 'create_topic' ? topics : collections;
        if (list.some((n) => n.parentId === (input.parentId ?? null) && norm(n.name) === norm(input.name)))
          throw { kind: 'validation', message: 'Ya existe con ese nombre', issues: [{ path: 'name', message: 'Ya existe con ese nombre' }] };
        const n = { id: nextRow++, parentId: input.parentId ?? null, name: input.name, domainId: input.domainId ?? null, description: '', archived: false, itemCount: 0 };
        list.push(n);
        return n;
      }
      case 'update_topic':
      case 'update_collection': {
        const list = cmd === 'update_topic' ? topics : collections;
        const n = list.find((x) => x.id === args.id)!;
        const u = args.update as { name?: string; parentId?: number | null; archived?: boolean };
        if (u.parentId === n.id) throw { kind: 'validation', message: 'No puedes mover un tema dentro de sí mismo' };
        Object.assign(n, { ...(u.name !== undefined && { name: u.name }), ...('parentId' in u && { parentId: u.parentId }), ...(u.archived !== undefined && { archived: u.archived }) });
        return n;
      }
      case 'list_tags':
        return tagList();
      case 'rename_tag': {
        const old = tagList().find((t) => t.id === args.id)!.name;
        for (const s of items.values()) s.detail.content.tags = s.detail.content.tags.map((t) => (t === old ? String(args.name) : t));
        return tagList();
      }
      case 'merge_tags': {
        const list = tagList();
        const from = list.find((t) => t.id === args.sourceId)!.name;
        const to = list.find((t) => t.id === args.targetId)!.name;
        for (const s of items.values()) s.detail.content.tags = [...new Set(s.detail.content.tags.map((t) => (t === from ? to : t)))];
        return tagList();
      }
      case 'set_item_favorite': {
        const s = get(args.id);
        s.detail.isFavorite = Boolean(args.favorite);
        return summary(s.detail);
      }
      case 'list_knowledge_items':
        return [...items.values()].map((s) => s.detail).filter((d) => !d.archivedAt).reverse().map(summary);
      case 'create_knowledge_item': {
        const raw = args.input as ItemInput;
        validate(raw);
        const content = withIds(raw);
        const id = nextId++;
        const detail: ItemDetail = {
          id,
          uid: `uid${id}`,
          content,
          cardType: types.find((t) => t.id === raw.cardTypeId)!,
          status: 'captured',
          reviewState: 'new',
          lastReviewedAt: null,
          isFavorite: false,
          currentVersion: 1,
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
          citations: citationsOf(content, [], raw),
          related: [],
          evidence: [],
          applications: [],
          statusOptions: [],
        };
        items.set(id, {
          detail,
          versions: [{ meta: { versionNo: 1, changeKind: 'create', createdAt: now }, content: structuredClone(content) }],
          history: [{ id: nextRow++, fromStatus: null, toStatus: 'captured', reason: 'Creación', createdAt: now }],
        });
        return refresh(items.get(id)!);
      }
      case 'get_knowledge_item':
        return refresh(get(args.id));
      case 'update_knowledge_item':
      case 'restore_item_version': {
        const s = get(args.id);
        if (args.expectedVersion !== s.detail.currentVersion) throw { kind: 'conflict', message: 'La tarjeta ha cambiado' };
        const raw =
          cmd === 'restore_item_version'
            ? structuredClone(s.versions.find((v) => v.meta.versionNo === args.versionNo)!.content)
            : (args.input as ItemInput);
        validate(raw);
        const content = withIds(raw);
        s.detail.citations = citationsOf(content, s.detail.citations, raw);
        s.detail.content = content;
        s.detail.currentVersion += 1;
        s.versions.push({
          meta: { versionNo: s.detail.currentVersion, changeKind: cmd === 'restore_item_version' ? 'restore' : 'edit', createdAt: now },
          content: structuredClone(content),
        });
        return refresh(s);
      }
      case 'set_item_archived': {
        const s = get(args.id);
        s.detail.archivedAt = args.archived ? now : null;
        return refresh(s);
      }
      case 'list_item_versions':
        return get(args.id).versions.map((v) => v.meta).reverse();
      case 'get_item_version': {
        const s = get(args.id);
        const v = s.versions.find((x) => x.meta.versionNo === args.versionNo)!;
        return {
          ...v.meta,
          payload: { schema: 1, status: s.detail.status, content: v.content, citations: [], ...(v.importRecordId ? { importRecordId: v.importRecordId } : {}) },
        };
      }
      case 'list_status_history':
        return [...get(args.id).history].reverse();
      case 'change_item_status': {
        const s = get(args.id);
        const to = args.to as KnowledgeStatus;
        const opt = options(s.detail).find((o) => o.status === to)!;
        const down = STATUSES.indexOf(to) < STATUSES.indexOf(s.detail.status);
        if (!down && !opt.allowed)
          throw { kind: 'validation', message: `Falta evidencia para «${opt.label}»`, issues: opt.missing.map((m) => ({ path: 'evidence', message: m })) };
        s.history.push({ id: nextRow++, fromStatus: s.detail.status, toStatus: to, reason: String(args.reason ?? ''), createdAt: now });
        s.detail.status = to;
        return refresh(s);
      }
      case 'record_evidence': {
        const input = args.input as { itemId: number; kind: 'practice' | 'retrieval'; outcome: 'success' | null; notes: string; occurredAt: string };
        const s = get(input.itemId);
        s.detail.evidence.unshift({ id: nextRow++, kind: input.kind, outcome: input.outcome ?? null, notes: input.notes, occurredAt: input.occurredAt, origin: 'manual', correctsId: null, corrected: false, createdAt: now });
        if (input.kind === 'retrieval') s.detail.lastReviewedAt = input.occurredAt;
        return refresh(s);
      }
      case 'record_application': {
        const input = args.input as { itemId: number; kind: ItemDetail['applications'][number]['kind']; description: string; occurredOn: string };
        const s = get(input.itemId);
        s.detail.applications.unshift({ id: nextRow++, kind: input.kind, description: input.description, occurredOn: input.occurredOn, correctsId: null, corrected: false, createdAt: now });
        return refresh(s);
      }
      case 'check_duplicates': {
        const key = norm(String(args.title)).replace(/\s+/g, ' ').trim();
        return [...items.values()]
          .map((x) => x.detail)
          .filter((d) => d.id !== args.excludeId && !d.archivedAt && norm(d.content.title).replace(/\s+/g, ' ').trim() === key)
          .map((d) => ({
            itemId: d.id,
            title: d.content.title,
            domainId: d.content.domainId,
            cardTypeLabel: d.cardType.label,
            exact: d.content.domainId === args.domainId && d.cardType.id === args.cardTypeId,
          }));
      }
      case 'pick_import_file':
        return imports.nextPreview ? structuredClone(imports.nextPreview) : null;
      case 'cancel_import':
        return null;
      case 'commit_import': {
        const preview = imports.nextPreview!;
        const decisions = args.decisions as { index: number; decision: 'create' | 'skip' }[];
        const itemIds: number[] = [];
        for (const d of decisions.filter((x) => x.decision === 'create')) {
          const card = preview.cards[d.index]!;
          const recordId = nextRow++;
          const created = handler('create_knowledge_item', {
            input: { ...emptyItem(card.domainId, types.find((t) => t.label === card.cardTypeLabel)!.id), title: card.title },
          }) as ItemDetail;
          const st = items.get(created.id)!;
          st.versions[0]!.meta.changeKind = 'import';
          st.versions[0]!.importRecordId = recordId;
          imports.records.set(recordId, {
            id: recordId,
            importId: 1,
            format: preview.format,
            fileName: preview.fileName,
            importedAt: now,
            position: card.position,
            rawText: `raw ${card.title}`,
            outcome: 'created',
            itemId: created.id,
            message: '',
          });
          itemIds.push(created.id);
        }
        const skipped = decisions.length - itemIds.length;
        return { importId: 1, created: itemIds.length, skippedDuplicate: skipped, skippedUser: 0, errors: preview.errors.length, itemIds };
      }
      case 'list_imports':
        return [];
      case 'get_import_record':
        return imports.records.get(Number(args.id));
      case 'export_knowledge':
        return { path: '/tmp/learn-os.json', itemCount: items.size };
      default:
        return NOT_HANDLED;
    }
  };

  const profile = installFakeBackend({ onboardingCompletedAt: '2026-12-10T09:00:00.000Z', onboardingStep: 6 }, handler);
  return { items, calls, types, profile, topics, collections, imports };
}
