import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { getAppInfo } from './app';
import { IpcError } from './core';
afterEach(() => clearMocks());
describe('getAppInfo', () => {
    it('devuelve versiones validadas', async () => {
        mockIPC((cmd) => (cmd === 'app_info' ? { appVersion: '0.1.0', schemaVersion: 1 } : undefined));
        await expect(getAppInfo()).resolves.toEqual({ appVersion: '0.1.0', schemaVersion: 1 });
    });
    it('convierte el error del backend en IpcError con kind y message', async () => {
        mockIPC(() => {
            throw { kind: 'db', message: 'database error: locked' };
        });
        const err = await getAppInfo().catch((e) => e);
        expect(err).toBeInstanceOf(IpcError);
        expect(err).toMatchObject({ kind: 'db', message: 'database error: locked' });
    });
    it('rechaza respuestas con forma inesperada', async () => {
        mockIPC(() => ({ appVersion: 1 }));
        await expect(getAppInfo()).rejects.toMatchObject({ kind: 'internal' });
    });
});
