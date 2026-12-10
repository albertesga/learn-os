import type { ItemDetail } from '@/lib/ipc/knowledge';
import type { Candidate, LearningSourceInput, SourceDetail } from '@/lib/ipc/sources';
import { emptyItem, type ItemInput } from '@/lib/ipc/knowledge';
import type { Marker, VideoSourceInput } from '@/lib/ipc/video';
import type { Segment, Transcript } from '@/lib/ipc/transcripts';
import { NOT_HANDLED } from './fakeBackend';
import { installKnowledgeBackend, type KnowledgeExtra } from './fakeKnowledge';

const now = '2026-12-10T10:00:00.000Z';

const fmt = (t: number) => {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};

function parseAt(at: string): number | null {
  const parts = at.trim().split(':');
  if (!at.trim() || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const n = parts.map(Number);
  if (n.slice(1).some((x) => x >= 60)) return null;
  return n.reduce((a, b) => a * 60 + b, 0);
}

const invalid = (path: string, message: string) => ({ kind: 'validation', message, issues: [{ path, message }] });

/** In-memory stand-in for the learning-source commands. */
export function sourcesHandler() {
  const sources = new Map<number, SourceDetail>();
  const opened: { sourceId: number; timestampId: number | null }[] = [];
  const candidates: Candidate[] = [];
  const videos = new Map<number, VideoSourceInput>();
  const chapters = new Map<number, Marker[]>();
  const videoCalls: { cmd: string; args: Record<string, unknown> }[] = [];
  const transcripts = new Map<number, Transcript[]>();
  const attachmentSource = new Map<number, number>();
  let next = 500;

  const get = (id: unknown) => {
    const d = sources.get(Number(id));
    if (!d) throw { kind: 'notFound', message: 'La fuente no existe' };
    return d;
  };
  const check = (input: LearningSourceInput) => {
    if (!input.title.trim()) throw invalid('title', 'La fuente necesita un título');
    if (input.url && !/^https?:\/\/\S+/.test(input.url)) throw invalid('url', 'Solo se admiten enlaces web (http o https)');
  };
  const seek = (d: SourceDetail) => d.source.kind === 'video' && /youtu\.?be/.test(d.source.url);
  const refresh = (d: SourceDetail) => {
    d.missingTranscript = d.source.kind === 'video' && !d.attachments.some((a) => a.kind === 'transcript' && !a.archivedAt);
    d.supportsSeek = seek(d);
    d.timestamps.sort((a, b) => a.seconds - b.seconds);
    return structuredClone(d);
  };

  const handler: KnowledgeExtra = (cmd, args, core) => {
    switch (cmd) {
      case 'list_learning_sources':
        return [...sources.values()]
          .filter((d) => !d.source.archivedAt)
          .map((d) => ({
            ...d.source,
            cardCount: new Set(d.linkedItems.map((l) => l.itemId)).size,
            excerptCount: d.excerpts.length,
            timestampCount: d.timestamps.length,
            attachmentCount: d.attachments.length,
          }));
      case 'list_sources':
        return [...sources.values()].map(({ source: s }) => ({
          id: s.id,
          kind: s.kind,
          title: s.title,
          author: s.author,
          url: s.url,
          publisher: s.publisher,
          publishedOn: s.publishedOn,
          reliabilityNotes: s.reliabilityNotes,
          createdAt: s.createdAt,
        }));
      case 'get_learning_source':
        return refresh(get(args.id));
      case 'create_learning_source': {
        const input = args.input as LearningSourceInput;
        check(input);
        const id = next++;
        const d: SourceDetail = {
          source: { ...structuredClone(input), id, createdAt: now, updatedAt: null, archivedAt: null },
          excerpts: [],
          timestamps: [],
          attachments: [],
          linkedItems: [],
          missingTranscript: false,
          supportsSeek: false,
        };
        sources.set(id, d);
        return refresh(d);
      }
      case 'update_learning_source': {
        const d = get(args.id);
        const input = args.input as LearningSourceInput;
        check(input);
        d.source = { ...d.source, ...structuredClone(input), updatedAt: now };
        return refresh(d);
      }
      case 'set_source_archived': {
        const d = get(args.id);
        d.source.archivedAt = args.archived ? now : null;
        return refresh(d);
      }
      case 'add_source_excerpt': {
        const d = get(args.sourceId);
        const i = args.input as { text: string; chapter: string; page: string; notes: string };
        if (!i.text.trim()) throw invalid('text', 'La cita no puede estar vacía');
        d.excerpts.push({ id: next++, ...i, createdAt: now, archivedAt: null, startSeconds: null, endSeconds: null, attachmentId: null });
        return refresh(d);
      }
      case 'add_video_timestamp': {
        const d = get(args.sourceId);
        const i = args.input as { at: string; label: string; notes: string };
        const seconds = parseAt(i.at);
        if (seconds === null) throw invalid('at', 'Marca de tiempo no válida (usa h:mm:ss, mm:ss o segundos)');
        d.timestamps.push({ id: next++, seconds, display: fmt(seconds), label: i.label, notes: i.notes, createdAt: now, archivedAt: null });
        return refresh(d);
      }
      case 'add_source_attachment': {
        const d = get(args.sourceId);
        const i = args.input as SourceDetail['attachments'][number];
        if (i.origin === 'lawful_source' && !i.originUrl.trim()) throw invalid('originUrl', 'Indica la URL de la fuente lícita');
        d.attachments.push({ ...i, id: next++, createdAt: now, archivedAt: null });
        return refresh(d);
      }
      case 'set_source_part_archived': {
        for (const d of sources.values()) {
          const list = args.part === 'excerpt' ? d.excerpts : args.part === 'timestamp' ? d.timestamps : d.attachments;
          const x = list.find((p) => p.id === args.id);
          if (x) {
            x.archivedAt = args.archived ? now : null;
            return refresh(d);
          }
        }
        throw { kind: 'notFound', message: 'El elemento no existe' };
      }
      case 'link_source_to_item': {
        const i = args.input as { sourceId: number; itemId: number; timestampId?: number | null; excerptId?: number | null };
        const d = get(i.sourceId);
        const item = core('get_knowledge_item', { id: i.itemId }) as ItemDetail;
        const ts = d.timestamps.find((t) => t.id === i.timestampId);
        d.linkedItems.push({
          citationId: next++,
          itemId: i.itemId,
          title: item.content.title,
          domainId: item.content.domainId,
          cardTypeLabel: item.cardType.label,
          excerptId: i.excerptId ?? null,
          timestampId: i.timestampId ?? null,
          page: '',
          timestampSeconds: ts?.seconds ?? null,
          createdAt: now,
          removedAt: null,
        });
        return refresh(d);
      }
      case 'generate_candidates': {
        const d = get(args.sourceId);
        const drafts: Omit<Candidate, 'id' | 'status' | 'itemId' | 'itemTitle' | 'createdAt' | 'decidedAt' | 'sourceId' | 'suggestedDomainId' | 'suggestedTypeKey' | 'videoSessionId'>[] = [
          ...d.source.mainConcepts.map((c) => ({ originKind: 'concept' as const, excerptId: null, timestampId: null, originLabel: 'Concepto principal', title: c, body: '' })),
          ...d.excerpts.filter((e) => !e.archivedAt).map((e) => ({ originKind: 'excerpt' as const, excerptId: e.id, timestampId: null, originLabel: 'Cita', title: e.text.split(' ').slice(0, 8).join(' '), body: e.text })),
          ...d.timestamps.filter((t) => !t.archivedAt && t.label).map((t) => ({ originKind: 'timestamp' as const, excerptId: null, timestampId: t.id, originLabel: `Marca ${t.display}`, title: t.label, body: t.notes })),
        ];
        let created = 0;
        for (const x of drafts) {
          const dup = candidates.some((c) => c.sourceId === d.source.id && c.originKind === x.originKind && c.title === x.title && c.excerptId === x.excerptId && c.timestampId === x.timestampId);
          if (dup) continue;
          candidates.push({ ...x, id: next++, sourceId: d.source.id, status: 'pending', itemId: null, itemTitle: null, createdAt: now, decidedAt: null, suggestedDomainId: null, suggestedTypeKey: null, videoSessionId: null });
          created++;
        }
        const missing = drafts.length ? [] : ['Añade conceptos principales en los datos de la fuente', 'Guarda citas literales'];
        return { created, missing, candidates: structuredClone(candidates.filter((c) => c.sourceId === d.source.id)) };
      }
      case 'list_candidates':
        return structuredClone(candidates.filter((c) => c.sourceId === Number(args.sourceId)));
      case 'add_manual_candidate': {
        const i = args.input as { sourceId: number; title: string; excerptId?: number | null; timestampId?: number | null };
        if (!i.title.trim()) throw invalid('title', 'Escribe un título');
        const d = get(i.sourceId);
        const t = d.timestamps.find((x) => x.id === i.timestampId);
        const c: Candidate = { id: next++, sourceId: i.sourceId, originKind: 'manual', excerptId: i.excerptId ?? null, timestampId: i.timestampId ?? null, originLabel: t ? `Marca ${t.display}` : 'Manual', title: i.title, body: '', status: 'pending', itemId: null, itemTitle: null, createdAt: now, decidedAt: null, suggestedDomainId: null, suggestedTypeKey: null, videoSessionId: null };
        candidates.push(c);
        return structuredClone(c);
      }
      case 'prepare_card_from_candidate': {
        const c = candidates.find((x) => x.id === args.candidateId)!;
        const input: ItemInput = {
          ...emptyItem(String(args.domainId), Number(args.cardTypeId)),
          title: c.title,
          notes: c.excerptId ? '' : c.body,
          citations: [{ id: null, sourceId: c.sourceId, newSource: null, page: '', timestampSeconds: null, excerpt: '', capturedAt: null, notes: '', excerptId: c.excerptId, timestampId: c.timestampId }],
        };
        return input;
      }
      case 'approve_candidate': {
        const c = candidates.find((x) => x.id === args.candidateId)!;
        if (c.status === 'approved') throw { kind: 'conflict', message: 'La propuesta ya está aprobada' };
        const item = core('create_knowledge_item', { input: args.input }) as ItemDetail;
        Object.assign(c, { status: 'approved', itemId: item.id, itemTitle: item.content.title, decidedAt: now });
        recordLink(c.sourceId, item, c.timestampId, c.excerptId);
        return item;
      }
      case 'set_candidate_rejected': {
        const c = candidates.find((x) => x.id === args.candidateId)!;
        c.status = args.rejected ? 'rejected' : 'pending';
        return structuredClone(c);
      }
      case 'open_source_url': {
        const d = get(args.sourceId);
        const timestampId = (args.timestampId as number | null) ?? null;
        opened.push({ sourceId: d.source.id, timestampId });
        const t = d.timestamps.find((x) => x.id === timestampId);
        return { seekHint: t && !seek(d) ? `Ve al minuto ${t.display}` : null };
      }
      case 'create_video_source':
      case 'update_video_source': {
        const input = args.input as LearningSourceInput;
        const video = args.video as VideoSourceInput;
        videoCalls.push({ cmd, args });
        check(input);
        if (video.location === 'local' && !/\.(mp4|m4v|mov|webm)$/i.test(video.localPath))
          throw invalid('localPath', 'Formato no admitido; usa .mp4, .m4v, .mov, .webm');
        let id: number;
        if (cmd === 'create_video_source') {
          id = next++;
          sources.set(id, {
            source: { ...structuredClone(input), id, createdAt: now, updatedAt: null, archivedAt: null },
            excerpts: [], timestamps: [], attachments: [], linkedItems: [], missingTranscript: false, supportsSeek: false,
          });
        } else {
          id = Number(args.id);
          const d = get(id);
          d.source = { ...d.source, ...structuredClone(input), updatedAt: now };
        }
        videos.set(id, structuredClone(video));
        return player(id);
      }
      case 'get_transcripts':
        videoCalls.push({ cmd, args });
        return structuredClone(transcripts.get(Number(args.sourceId)) ?? []);
      case 'add_transcript': {
        videoCalls.push({ cmd, args });
        const d = get(args.sourceId);
        const i = args.input as { title: string; body: string; origin: Transcript['origin']; originUrl: string };
        if (i.origin === 'lawful_source' && !i.originUrl.trim()) throw invalid('originUrl', 'Indica la URL de la fuente lícita');
        const segments: Segment[] = [];
        for (const line of i.body.split('\n').filter((l) => l.trim())) {
          const m = /^\[(\d+:\d{2})(?:-(\d+:\d{2}))?\]\s*(?:([A-Z][^:]{0,39}):\s)?(.*)$/.exec(line.trim());
          const start = m ? parseAt(m[1]!) : null;
          segments.push({ id: next++, ordinal: segments.length, startSeconds: start, startDisplay: start == null ? '' : fmt(start), endSeconds: m?.[2] ? parseAt(m[2]) : null, speaker: m?.[3] ?? '', section: '', text: (m ? m[4]! : line).trim() });
        }
        if (!segments.length) throw invalid('body', 'La transcripción está vacía');
        segments.forEach((sg, k) => {
          const nxt = segments.slice(k + 1).find((x) => x.startSeconds != null);
          sg.endSeconds ??= sg.startSeconds != null && nxt ? nxt.startSeconds : null;
        });
        const gaps = segments.flatMap((sg, k) => {
          const prev = segments[k - 1];
          const pe = prev?.endSeconds ?? prev?.startSeconds;
          return sg.startSeconds != null && pe != null && sg.startSeconds - pe > 30
            ? [{ fromSeconds: pe, toSeconds: sg.startSeconds, label: `Sin transcripción (${fmt(pe)}–${fmt(sg.startSeconds)})` }]
            : [];
        });
        const t: Transcript = { attachmentId: next++, title: i.title, origin: i.origin, originUrl: i.originUrl, createdAt: now, segments, gaps };
        transcripts.set(d.source.id, [...(transcripts.get(d.source.id) ?? []), t]);
        attachmentSource.set(t.attachmentId, d.source.id);
        d.attachments.push({ id: t.attachmentId, kind: 'transcript', title: i.title, body: i.body, origin: i.origin, originUrl: i.originUrl, createdAt: now, archivedAt: null });
        return structuredClone(t);
      }
      case 'create_excerpt_from_segments': {
        videoCalls.push({ cmd, args });
        const sid = attachmentSource.get(Number(args.attachmentId))!;
        const d = get(sid);
        const t = transcripts.get(sid)!.find((x) => x.attachmentId === args.attachmentId)!;
        const ords = args.ordinals as number[];
        if (!ords.length || ords.some((o, k) => k > 0 && o !== ords[k - 1]! + 1)) throw invalid('ordinals', 'Selecciona segmentos contiguos');
        const segs = ords.map((o) => t.segments[o]!);
        const text = segs.map((x) => x.text).join(' ');
        const last = segs[segs.length - 1]!;
        const ex = { id: next++, text, chapter: segs[0]!.section, page: '', notes: '', createdAt: now, archivedAt: null, startSeconds: segs[0]!.startSeconds, endSeconds: last.endSeconds ?? last.startSeconds, attachmentId: t.attachmentId };
        d.excerpts.push(ex);
        const c: Candidate = { id: next++, sourceId: sid, originKind: 'excerpt', excerptId: ex.id, timestampId: null, originLabel: 'Cita', title: text.split(' ').slice(0, 8).join(' '), body: text, status: 'pending', itemId: null, itemTitle: null, createdAt: now, decidedAt: null, suggestedDomainId: null, suggestedTypeKey: null, videoSessionId: null };
        candidates.push(c);
        return { excerptId: ex.id, candidate: structuredClone(c) };
      }
      case 'get_video_player':
        return player(Number(args.sourceId));
      case 'add_video_marker': {
        const d = get(args.sourceId);
        videoCalls.push({ cmd, args });
        const seconds = parseAt(String(args.at));
        if (seconds === null) throw invalid('at', 'Marca de tiempo no válida (usa h:mm:ss, mm:ss o segundos)');
        const label = String(args.label ?? '');
        if (args.kind === 'chapter') {
          if (!label.trim()) throw invalid('label', 'El capítulo necesita un título');
          const list = chapters.get(d.source.id) ?? [];
          list.push({ id: next++, kind: 'chapter', seconds, display: fmt(seconds), label, notes: '', createdAt: now });
          chapters.set(d.source.id, list);
        } else {
          d.timestamps.push({ id: next++, seconds, display: fmt(seconds), label, notes: String(args.notes ?? ''), createdAt: now, archivedAt: null });
        }
        return player(d.source.id);
      }
      case 'get_youtube_embed': {
        videoCalls.push({ cmd, args });
        const m = /(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(get(args.sourceId).source.url);
        if (!m) throw invalid('url', 'Este vídeo no se puede reproducir embebido; ábrelo en el navegador');
        return `https://www.youtube-nocookie.com/embed/${m[1]}?start=${String(args.startSeconds)}&rel=0`;
      }
      case 'prepare_local_video':
        videoCalls.push({ cmd, args });
        return videos.get(Number(args.sourceId))?.localPath ?? '';
      case 'open_local_video':
        videoCalls.push({ cmd, args });
        return null;
      case 'open_video_at': {
        videoCalls.push({ cmd, args });
        const d = get(args.sourceId);
        return { seekHint: seek(d) ? null : `Ve al minuto ${fmt(Number(args.seconds))}` };
      }
      default:
        return NOT_HANDLED;
    }
  };

  /** VideoPlayer DTO built from the stored source, video data, marks and chapters. */
  const player = (id: number) => {
    const d = get(id);
    const v = videos.get(id) ?? { videoKind: 'other', location: 'web', localPath: '', duration: '', language: '' };
    const marks: Marker[] = d.timestamps
      .filter((t) => !t.archivedAt)
      .map((t) => ({ id: t.id, kind: 'mark', seconds: t.seconds, display: t.display, label: t.label, notes: t.notes, createdAt: t.createdAt }));
    const m = /(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(d.source.url);
    return {
      source: structuredClone(d.source),
      video: {
        videoKind: v.videoKind,
        location: v.location,
        localPath: v.localPath,
        durationSeconds: v.duration ? parseAt(v.duration) : null,
        durationDisplay: v.duration ? fmt(parseAt(v.duration) ?? 0) : '',
        language: v.language,
        fileExists: v.location === 'local' ? true : null,
      },
      youtubeId: v.location === 'web' && m ? m[1] : null,
      supportsSeek: seek(d),
      markers: [...marks, ...(chapters.get(id) ?? [])].sort((a, b) => a.seconds - b.seconds),
    };
  };

  /** Registers a card created from a source (used by fakes of later features). */
  const recordLink = (sourceId: number, item: ItemDetail, timestampId: number | null = null, excerptId: number | null = null) => {
    const d = get(sourceId);
    d.linkedItems.push({
      citationId: next++,
      itemId: item.id,
      title: item.content.title,
      domainId: item.content.domainId,
      cardTypeLabel: item.cardType.label,
      excerptId,
      timestampId,
      page: '',
      timestampSeconds: d.timestamps.find((t) => t.id === timestampId)?.seconds ?? null,
      createdAt: now,
      removedAt: null,
    });
  };

  return { handler, sources, opened, candidates, videos, videoCalls, recordLink, nextId: () => next++ };
}

/** Knowledge backend plus sources, chaining further handlers. */
export function installSourcesBackend(more?: KnowledgeExtra) {
  const src = sourcesHandler();
  const backend = installKnowledgeBackend((cmd, args, core) => {
    if (more) {
      const r = more(cmd, args, core);
      if (r !== NOT_HANDLED) return r;
    }
    return src.handler(cmd, args, core);
  });
  return { ...backend, src };
}
