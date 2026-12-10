import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import type { ReactNode } from 'react';
import { getAppInfo } from '@/lib/ipc/app';

export function AppShell({ children }: { children: ReactNode }) {
  const info = useQuery({ queryKey: ['app-info'], queryFn: getAppInfo });
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b bg-card px-6 py-3">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <BookOpen aria-hidden className="size-5 text-primary" />
          LEARN OS
        </div>
        <span className="text-xs text-muted-foreground" data-testid="app-version">
          {info.data ? `v${info.data.appVersion} · esquema ${info.data.schemaVersion}` : null}
        </span>
      </header>
      {info.isError && (
        <p role="alert" className="border-b border-destructive/40 bg-destructive/5 px-6 py-2 text-sm text-destructive">
          {info.error.message}
        </p>
      )}
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
