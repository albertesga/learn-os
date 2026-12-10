import { NOT_HANDLED } from './fakeBackend';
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
export function videoSessionsHandler(opts: { dueNow?: boolean } = {}) {
  let session: VideoSession | null = null;
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  let nextId = 1;

  const snapshot = () => structuredClone(session!);
  const handler = (cmd: string, args: Record<string, unknown>) => {
    if (!cmd.includes('video') && !cmd.includes('activity') && !cmd.includes('prediction')) return NOT_HANDLED;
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
      default:
        return NOT_HANDLED;
    }
  };
  return { handler, calls };
}
