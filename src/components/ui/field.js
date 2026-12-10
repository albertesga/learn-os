import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from 'react';
import { cn } from '@/lib/utils';
const control = 'w-full rounded-md border bg-card px-3 py-2 text-sm placeholder:text-muted-foreground disabled:opacity-50';
export function Field({ label, hint, error, children }) {
    const id = useId();
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
    return (_jsxs("div", { className: "space-y-1.5", children: [_jsx("label", { htmlFor: id, className: "block text-sm font-medium", children: label }), children(id, describedBy), hint && (_jsx("p", { id: hintId, className: "text-xs text-muted-foreground", children: hint })), error && (_jsx("p", { id: errorId, role: "alert", className: "text-xs text-destructive", children: error }))] }));
}
export function Input({ className, ...props }) {
    return _jsx("input", { className: cn(control, 'h-9', className), ...props });
}
export function Textarea({ className, ...props }) {
    return _jsx("textarea", { className: cn(control, 'min-h-20', className), ...props });
}
export function Select({ className, ...props }) {
    return _jsx("select", { className: cn(control, 'h-9', className), ...props });
}
