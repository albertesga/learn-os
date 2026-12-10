import { jsx as _jsx } from "react/jsx-runtime";
import { AppShell } from './AppShell';
import { Providers } from './providers';
export function App() {
    return (_jsx(Providers, { children: _jsx(AppShell, { children: _jsx("p", { className: "text-muted-foreground", children: "Bienvenido a LEARN OS." }) }) }));
}
