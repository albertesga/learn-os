import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from '@/lib/utils';
/** Toggleable option rendered as a pressed/unpressed button. */
export function Chip({ selected, onToggle, children }) {
    return (_jsx("button", { type: "button", "aria-pressed": selected, onClick: onToggle, className: cn('rounded-full border px-3 py-1 text-sm transition-colors', selected ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'), children: children }));
}
