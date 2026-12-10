import { z } from 'zod';
import { call } from './core';
import { candidateSchema, type AttachmentOrigin } from './sources';

export const segmentSchema = z.object({
  id: z.number().int(),
  ordinal: z.number().int(),
  startSeconds: z.number().int().nullable(),
  startDisplay: z.string(),
  endSeconds: z.number().int().nullable(),
  speaker: z.string(),
  section: z.string(),
  text: z.string(),
});
export type Segment = z.infer<typeof segmentSchema>;

export const gapSchema = z.object({ fromSeconds: z.number().int(), toSeconds: z.number().int(), label: z.string() });

export const transcriptSchema = z.object({
  attachmentId: z.number().int(),
  title: z.string(),
  origin: z.enum(['user_provided', 'lawful_source', 'official_api']),
  originUrl: z.string(),
  createdAt: z.string(),
  segments: z.array(segmentSchema),
  gaps: z.array(gapSchema),
});
export type Transcript = z.infer<typeof transcriptSchema>;

export interface TranscriptInput {
  title: string;
  body: string;
  origin: AttachmentOrigin;
  originUrl: string;
}

export const transcriptFileSchema = z.object({ fileName: z.string(), text: z.string() });

export const pickTranscriptFile = () => call('pick_transcript_file', {}, transcriptFileSchema.nullable());
export const addTranscript = (sourceId: number, input: TranscriptInput) =>
  call('add_transcript', { sourceId, input }, transcriptSchema);
export const getTranscripts = (sourceId: number) => call('get_transcripts', { sourceId }, z.array(transcriptSchema));
export const createExcerptFromSegments = (attachmentId: number, ordinals: number[]) =>
  call('create_excerpt_from_segments', { attachmentId, ordinals }, z.object({ excerptId: z.number().int(), candidate: candidateSchema }));
