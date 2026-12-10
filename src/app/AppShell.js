import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { getAppInfo } from '@/lib/ipc/app';
export function AppShell({ children }) {
    const info = useQuery({ queryKey: ['app-info'], queryFn: getAppInfo });
    return (_jsxs("div", { className: "flex min-h-screen flex-col", children: [_jsxs("header", { className: "flex items-center justify-between border-b bg-card px-6 py-3", children: [_jsxs("div", { className: "flex items-center gap-2 font-semibold tracking-tight", children: [_jsx(BookOpen, { "aria-hidden": true, className: "size-5 text-primary" }), "LEARN OS"] }), _jsx("span", { className: "text-xs text-muted-foreground", "data-testid": "app-version", children: info.data ? `v${info.data.appVersion} · esquema ${info.data.schemaVersion}` : null })] }), _jsx("main", { className: "mx-auto w-full max-w-4xl flex-1 px-6 py-8", children: children })] }));
}
