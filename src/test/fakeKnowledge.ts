import type {
  CardType,
  ItemDetail,
  ItemInput,
  KnowledgeStatus,
  StatusOption,
  VersionMeta,
} from '@/lib/ipc/knowledge';
import { STATUS_LABELS, STATUSES } from '@/lib/ipc/knowledge';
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
  versions: { meta: VersionMeta; content: ItemInput }[];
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

export function installKnowledgeBackend() {
  const types = fixtureCardTypes();
  const items = new Map<number, Stored>();
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  let nextId = 1;
  let nextRow = 1000;
  const now = '2026-12-10T10:00:00.000Z';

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

  const handler = (cmd: string, args: Record<string, unknown>): unknown => {
    calls.push({ cmd, args: structuredClone(args) });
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
      case 'list_knowledge_items':
        return [...items.values()]
          .map((s) => s.detail)
          .filter((d) => !d.archivedAt)
          .reverse()
          .map((d) => ({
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
          }));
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
        return { ...v.meta, payload: { schema: 1, status: s.detail.status, content: v.content, citations: [] } };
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
      default:
        return NOT_HANDLED;
    }
  };

  const profile = installFakeBackend({ onboardingCompletedAt: '2026-12-10T09:00:00.000Z', onboardingStep: 6 }, handler);
  return { items, calls, types, profile };
}
