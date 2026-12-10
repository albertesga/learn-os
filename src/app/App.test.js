import { jsx as _jsx } from "react/jsx-runtime";
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { App } from './App';
afterEach(() => clearMocks());
it('muestra el layout con la versión de la app', async () => {
    mockIPC((cmd) => (cmd === 'app_info' ? { appVersion: '0.1.0', schemaVersion: 1 } : undefined));
    render(_jsx(App, {}));
    expect(screen.getByText('LEARN OS')).toBeInTheDocument();
    expect(await screen.findByText('v0.1.0 · esquema 1')).toBeInTheDocument();
});
