import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { installFakeBackend } from '@/test/fakeBackend';
import { App } from './App';

afterEach(() => clearMocks());

it('muestra el layout con la versión y arranca el onboarding', async () => {
  installFakeBackend();
  render(<App />);
  expect(screen.getByText('LEARN OS')).toBeInTheDocument();
  expect(await screen.findByText('v0.1.0 · esquema 3')).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Perfil' })).toBeInTheDocument();
});
