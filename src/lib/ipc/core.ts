import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { z } from 'zod';

export const appErrorSchema = z.object({
  kind: z.enum(['validation', 'notFound', 'conflict', 'db', 'internal']),
  message: z.string(),
  issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
});

export type AppError = z.infer<typeof appErrorSchema>;

export class IpcError extends Error {
  readonly kind: AppError['kind'];
  readonly issues: NonNullable<AppError['issues']>;

  constructor(error: AppError) {
    super(error.message);
    this.name = 'IpcError';
    this.kind = error.kind;
    this.issues = error.issues ?? [];
  }
}

export function toIpcError(raw: unknown): IpcError {
  const parsed = appErrorSchema.safeParse(raw);
  if (parsed.success) return new IpcError(parsed.data);
  const message = raw instanceof Error ? raw.message : typeof raw === 'string' ? raw : 'Error desconocido';
  return new IpcError({ kind: 'internal', message });
}

/** The only place that calls `invoke`. Validates the response shape with Zod. */
export async function call<T>(command: string, args: Record<string, unknown>, schema: z.ZodType<T>): Promise<T> {
  let result: unknown;
  try {
    result = await invoke(command, args);
  } catch (raw) {
    throw toIpcError(raw);
  }
  const parsed = schema.safeParse(result);
  if (!parsed.success) {
    throw new IpcError({ kind: 'internal', message: `Respuesta inesperada de ${command}` });
  }
  return parsed.data;
}

/**
 * URL the webview can load a local video from (the `asset:` protocol). It only works for a file the
 * backend authorized with `prepare_local_video`; this builds a string and calls nothing.
 */
export const assetUrl = (path: string) => convertFileSrc(path);
