import { z } from 'zod';
import { call } from './core';
import { learningSourceSchema, type LearningSourceInput } from './sources';

export const videoKindSchema = z.enum(['youtube', 'documentary', 'lecture', 'talk', 'interview', 'other']);
export type VideoKind = z.infer<typeof videoKindSchema>;
export const VIDEO_KIND_LABELS: Record<VideoKind, string> = {
  youtube: 'YouTube',
  documentary: 'Documental',
  lecture: 'Conferencia o clase',
  talk: 'Charla',
  interview: 'Entrevista',
  other: 'Otro',
};

export const videoLocationSchema = z.enum(['web', 'local']);
export type VideoLocation = z.infer<typeof videoLocationSchema>;

export const markerKindSchema = z.enum(['mark', 'chapter']);
export type MarkerKind = z.infer<typeof markerKindSchema>;

export interface VideoSourceInput {
  videoKind: VideoKind;
  location: VideoLocation;
  localPath: string;
  /** `h:mm:ss`, `mm:ss` or seconds; empty = unknown. */
  duration: string;
  language: string;
}

export const emptyVideoSource = (): VideoSourceInput => ({
  videoKind: 'other',
  location: 'web',
  localPath: '',
  duration: '',
  language: '',
});

export const videoSourceSchema = z.object({
  videoKind: videoKindSchema,
  location: videoLocationSchema,
  localPath: z.string(),
  durationSeconds: z.number().int().nullable(),
  durationDisplay: z.string(),
  language: z.string(),
  fileExists: z.boolean().nullable(),
});
export type VideoSource = z.infer<typeof videoSourceSchema>;

/** Editable form of a stored video source. */
export const toVideoInput = (v: VideoSource): VideoSourceInput => ({
  videoKind: v.videoKind,
  location: v.location,
  localPath: v.localPath,
  duration: v.durationDisplay,
  language: v.language,
});

export const markerSchema = z.object({
  id: z.number().int(),
  kind: markerKindSchema,
  seconds: z.number().int(),
  display: z.string(),
  label: z.string(),
  notes: z.string(),
  createdAt: z.string(),
});
export type Marker = z.infer<typeof markerSchema>;

export const videoPlayerSchema = z.object({
  source: learningSourceSchema,
  video: videoSourceSchema,
  youtubeId: z.string().nullable(),
  supportsSeek: z.boolean(),
  markers: z.array(markerSchema),
});
export type VideoPlayer = z.infer<typeof videoPlayerSchema>;

export const getVideoPlayer = (sourceId: number) => call('get_video_player', { sourceId }, videoPlayerSchema);
export const createVideoSource = (input: LearningSourceInput, video: VideoSourceInput) =>
  call('create_video_source', { input, video }, videoPlayerSchema);
export const updateVideoSource = (id: number, input: LearningSourceInput, video: VideoSourceInput) =>
  call('update_video_source', { id, input, video }, videoPlayerSchema);
export const addVideoMarker = (sourceId: number, kind: MarkerKind, at: string, label = '', notes = '') =>
  call('add_video_marker', { sourceId, kind, at, label, notes }, videoPlayerSchema);
export const getYoutubeEmbed = (sourceId: number, startSeconds: number) =>
  call('get_youtube_embed', { sourceId, startSeconds }, z.string());
export const pickLocalVideo = () => call('pick_local_video', {}, z.string().nullable());
export const prepareLocalVideo = (sourceId: number) => call('prepare_local_video', { sourceId }, z.string());
export const openLocalVideo = (sourceId: number) => call('open_local_video', { sourceId }, z.null());
export const openVideoAt = (sourceId: number, seconds: number) =>
  call('open_video_at', { sourceId, seconds }, z.object({ seekHint: z.string().nullable() }));
