import { z } from 'zod';
import { call } from './core';
export const appInfoSchema = z.object({ appVersion: z.string(), schemaVersion: z.number().int() });
export const getAppInfo = () => call('app_info', {}, appInfoSchema);
