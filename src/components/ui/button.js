import { jsx as _jsx } from "react/jsx-runtime";
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const buttonVariants = cva('inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4', {
    variants: {
        variant: {
            default: 'bg-primary text-primary-foreground hover:bg-primary/90',
            outline: 'border bg-card hover:bg-muted',
            ghost: 'hover:bg-muted',
            accent: 'bg-accent text-accent-foreground hover:bg-accent/90',
        },
        size: { default: 'h-9 px-4', sm: 'h-8 px-3 text-xs', icon: 'size-8' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
});
export function Button({ className, variant, size, asChild, type, ...props }) {
    const Comp = asChild ? Slot : 'button';
    return (_jsx(Comp, { className: cn(buttonVariants({ variant, size }), className), type: asChild ? undefined : (type ?? 'button'), ...props }));
}
