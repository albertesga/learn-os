import { NOT_HANDLED } from './fakeBackend';
import type { Candidate } from '@/lib/ipc/sources';
import type { Consolidation, FollowUp } from '@/lib/ipc/videoConsolidation';
import type {
  ActivityType,
  VideoActivity,
  VideoNote,
  VideoPrompt,
  VideoSession,
} from '@/lib/ipc/videoSessions';

const now = '2026-12-10T10:00:00.000Z';

export const TYPES: ActivityType[] = [
  {
    key: 'pause_recall',
    domainId: null,
    label: 'Pausa y recuerda',
    instructions: 'Escribe lo que recuerdas de este tramo.',
    fields: [{ key: 'recall', label: 'Lo que recuerdo de este tramo', kind: 'long_text' }],
    criteria: [],
    rubricLabel: null,
    retrievalFirst: true,
  },
  {
    key: 'predict',
    domainId: null,
    label: 'Predice lo siguiente',
    instructions: 'Escribe qué crees que ocurrirá.',
    fields: [{ key: 'prediction', label: 'Mi predicción', kind: 'long_text' }],
    criteria: [],
    rubricLabel: null,
    retrievalFirst: false,
  },
];

/** In-memory stand-in for the video-session commands. `dueNow` makes a pause prompt due at once. */
export function videoSessionsHandler(opts: { dueNow?: boolean; followUpsDue?: boolean } = {}) {
  let session: VideoSession | null = null;
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  let nextId = 1;
  // Shared with the sources fake so approved proposals go through the real approval flow.
  let shared: Candidate[] = [];
  const mainConcepts: string[] = [];
  const followUps: FollowUp[] = [];
  let due: { id: number; sessionId: number }[] = [];
  const answers: unknown[] = [];

  const norm = (t: string) => t.trim().toLowerCase().replace(/\s+/g, ' ');
  const consolidation = (): Consolidation => {
    const s = session!;
    const live = (k: VideoNote['kind']) => s.notes.filter((n) => n.kind === k && !n.archivedAt);
    return {
      session: structuredClone(s),
      mainConcepts: [...mainConcepts],
      conceptProposals: live('concept').map((n) => ({ text: n.body, confirmed: mainConcepts.some((m) => norm(m) === norm(n.body)) })),
      questions: structuredClone(live('question')),
      verifyNotes: structuredClone(live('verify')),
      sourceChecks: [],
      candidates: structuredClone(shared.filter((c) => c.videoSessionId === s.id)),
      followUps: structuredClone(followUps),
    };
  };

  const snapshot = () => structuredClone(session!);
  const handler = (cmd: string, args: Record<string, unknown>) => {
    if (!cmd.includes('video') && !cmd.includes('activity') && !cmd.includes('prediction') && cmd !== 'list_pending_verification') return NOT_HANDLED;
    calls.push({ cmd, args });
    switch (cmd) {
      case 'get_video_setup':
        return { domainId: args.domainId, pauseIntervalMinutes: 10, minPauseMinutes: 2, maxPauseMinutes: 60, types: TYPES };
      case 'get_open_video_session':
        return session && session.status !== 'completed' ? snapshot() : null;
      case 'start_video_session': {
        const i = args.input as { sourceId: number; domainId: string; objective: string; pauseIntervalMinutes: number | null; activityKeys: string[] };
        session = {
          id: 1,
          sourceId: i.sourceId,
          sourceTitle: 'Roma',
          domainId: i.domainId,
          objective: i.objective,
          pauseIntervalMinutes: i.pauseIntervalMinutes,
          activityKeys: i.activityKeys,
          status: 'active',
          positionSeconds: 0,
          lastPausePosition: 0,
          nextPauseAt: i.pauseIntervalMinutes == null ? null : opts.dueNow ? 0 : i.pauseIntervalMinutes * 60,
          startedAt: now,
          endedAt: null,
          activeSeconds: 0,
          running: true,
          reflection: '',
          notes: [],
          activities: [],
          markCount: 0,
        };
        return snapshot();
      }
      case 'get_video_session':
        return snapshot();
      case 'video_session_event':
        session!.status = args.event === 'pause' ? 'paused' : 'active';
        return snapshot();
      case 'touch_video_session':
        return null;
      case 'set_video_pause_mode':
        session!.pauseIntervalMinutes = args.interval as number | null;
        session!.nextPauseAt = args.interval == null ? null : (args.interval as number) * 60;
        if (args.activityKeys) session!.activityKeys = args.activityKeys as string[];
        return snapshot();
      case 'next_video_prompt': {
        if (!session || session.nextPauseAt == null) return null;
        const prompt: VideoPrompt = { activity: TYPES[0]!, windowStart: 0, position: Number(args.position) };
        return prompt;
      }
      case 'resolve_video_prompt':
        session!.nextPauseAt = 600;
        return snapshot();
      case 'add_video_note': {
        const i = args.input as { at: string; kind: VideoNote['kind']; body: string };
        if (!i.body.trim()) throw { kind: 'validation', message: 'Escribe la nota', issues: [{ path: 'body', message: 'Escribe la nota' }] };
        session!.notes.push({ id: nextId++, sessionId: 1, seconds: 0, display: i.at, kind: i.kind, body: i.body, verifiedAt: null, createdAt: now, archivedAt: null });
        return snapshot();
      }
      case 'record_video_activity': {
        const i = args.input as { typeKey: string; seconds: number; response: Record<string, unknown> };
        const t = TYPES.find((x) => x.key === i.typeKey)!;
        const activity: VideoActivity = {
          id: nextId++, sessionId: 1, typeKey: t.key, label: t.label, seconds: i.seconds, windowStartSeconds: 0,
          response: i.response, selfCheck: null, outcome: null, createdAt: now,
        };
        session!.activities.push(activity);
        session!.nextPauseAt = session!.pauseIntervalMinutes == null ? null : 600;
        const reveal = t.retrievalFirst
          ? { windowStart: 0, windowEnd: i.seconds, notes: [], marks: [], segments: [], noTranscript: true }
          : null;
        return { activity, reveal };
      }
      case 'save_activity_self_check': {
        const a = session!.activities.find((x) => x.id === args.activityId)!;
        a.selfCheck = args.check as VideoActivity['selfCheck'];
        return structuredClone(a);
      }
      case 'set_prediction_outcome': {
        const a = session!.activities.find((x) => x.id === args.activityId)!;
        a.outcome = args.outcome as VideoActivity['outcome'];
        return structuredClone(a);
      }
      case 'finish_video_session':
        session!.status = 'completed';
        session!.reflection = String(args.reflection ?? '');
        return snapshot();
      case 'get_video_consolidation':
        return consolidation();
      case 'confirm_video_concepts':
        for (const c of args.concepts as string[]) {
          if (mainConcepts.some((m) => norm(m) === norm(c))) continue;
          mainConcepts.push(c.trim());
          shared.push({
            id: 900 + shared.length, sourceId: session!.sourceId, originKind: 'concept', excerptId: null, timestampId: null, originLabel: 'Concepto principal',
            title: c.trim(), body: '', status: 'pending', itemId: null, itemTitle: null, createdAt: now, decidedAt: null,
            suggestedDomainId: 'history', suggestedTypeKey: 'event', videoSessionId: session!.id,
          });
        }
        return consolidation();
      case 'generate_video_candidates': {
        for (const n of session!.notes.filter((x) => x.kind === 'concept' && mainConcepts.some((m) => norm(m) === norm(x.body)))) {
          if (shared.some((c) => c.title === n.body && c.videoSessionId === session!.id)) continue;
          shared.push({
            id: 900 + shared.length, sourceId: session!.sourceId, originKind: 'concept', excerptId: null, timestampId: null, originLabel: 'Concepto principal',
            title: n.body, body: '', status: 'pending', itemId: null, itemTitle: null, createdAt: now, decidedAt: null,
            suggestedDomainId: 'history', suggestedTypeKey: 'event', videoSessionId: session!.id,
          });
        }
        return consolidation();
      }
      case 'verify_video_note': {
        const n = session!.notes.find((x) => x.id === args.noteId)!;
        n.verifiedAt = now;
        return structuredClone(n);
      }
      case 'list_pending_verification':
        return (session?.notes ?? []).filter((n) => n.kind === 'verify' && !n.verifiedAt).map((n) => ({ note: structuredClone(n), sourceTitle: 'Roma' }));
      case 'schedule_video_follow_up': {
        const i = args.input as { inDays?: number; date?: string };
        const f: FollowUp = { id: nextId++, sessionId: session!.id, dueOn: i.date ?? `+${i.inDays}d`, doneAt: null };
        followUps.push(f);
        due.push({ id: f.id, sessionId: f.sessionId });
        return consolidation();
      }
      case 'list_due_video_follow_ups':
        return opts.followUpsDue
          ? due.map((d) => ({ id: d.id, sessionId: d.sessionId, sourceId: 1, sourceTitle: 'Roma', domainId: 'history', dueOn: '2026-12-09', overdue: true }))
          : [];
      case 'get_video_follow_up':
        return {
          followUp: { id: args.id, sessionId: 1, sourceId: 1, sourceTitle: 'Roma', domainId: 'history', dueOn: '2026-12-09', overdue: true },
          questions: session!.notes.filter((n) => n.kind === 'question'),
          concepts: [],
        };
      case 'complete_video_follow_up': {
        if ((args.answers as { answer: string }[]).every((a) => !a.answer.trim())) {
          throw { kind: 'validation', message: 'Responde de memoria al menos una pregunta antes de ver las notas', issues: [{ path: 'answers', message: 'Responde de memoria al menos una pregunta antes de ver las notas' }] };
        }
        answers.push(args.answers);
        due = due.filter((d) => d.id !== args.id);
        return { followUp: { id: args.id, sessionId: 1, dueOn: '2026-12-09', doneAt: now }, notes: structuredClone(session!.notes), cards: [] };
      }
      case 'list_video_sessions':
        return session && session.status === 'completed'
          ? [{ id: 1, sourceId: session.sourceId, sourceTitle: 'Roma', domainId: session.domainId, status: 'completed', startedAt: now, endedAt: now, activeSeconds: 600, noteCount: session.notes.length, activityCount: session.activities.length, cardCount: shared.filter((c) => c.status === 'approved').length }]
          : [];
      default:
        return NOT_HANDLED;
    }
  };
  const bind = (c: Candidate[]) => {
    shared = c;
  };
  return { handler, calls, bind, answers };
}
