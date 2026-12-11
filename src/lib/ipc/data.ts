import { z } from 'zod';
import { call } from './core';

export const CONFIRM_RESTORE = 'RESTAURAR';
export const CONFIRM_RESET = 'BORRAR TODO';
export const CONFIRM_AUDIO = 'BORRAR AUDIO';

export const EXPORT_FORMATS = ['json', 'csv', 'markdown'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

const savedSchema = z.object({ fileName: z.string(), bytes: z.number() }).nullable();
const backupSummarySchema = z.object({
  fileName: z.string(),
  createdAt: z.string(),
  appVersion: z.string(),
  schemaVersion: z.number(),
  files: z.number(),
  audioFiles: z.number(),
});
export type BackupSummary = z.infer<typeof backupSummarySchema>;

const statusSchema = z.object({ audioFiles: z.number(), audioBytes: z.number(), schemaVersion: z.number() });
const eventSchema = z.object({ id: z.number(), kind: z.string(), detail: z.record(z.string(), z.unknown()), createdAt: z.string() });
export type DataEvent = z.infer<typeof eventSchema>;

const restoreSchema = z.object({
  manifest: z.object({ createdAt: z.string(), schemaVersion: z.number() }).passthrough(),
  preRestoreFile: z.string(),
  audioFiles: z.number(),
});

// Paths are never sent from the webview: the backend opens the native dialogs itself.
export const getDataStatus = () => call('data_status', {}, statusSchema);
export const listDataEvents = () => call('list_data_events', {}, z.array(eventSchema));
export const exportData = (format: ExportFormat) => call('data_export', { format }, savedSchema);
export const createBackup = () => call('backup_create', {}, backupSummarySchema.nullable());
export const pickBackup = () => call('backup_pick', {}, backupSummarySchema.nullable());
export const restoreBackup = (confirmation: string) => call('backup_restore', { confirmation }, restoreSchema);
export const resetData = (confirmation: string, keepSafetyCopy: boolean) =>
  call('data_reset', { confirmation, keepSafetyCopy }, z.string().nullable());
export const deleteAllAudio = (confirmation: string) => call('audio_delete_all', { confirmation }, z.number());
