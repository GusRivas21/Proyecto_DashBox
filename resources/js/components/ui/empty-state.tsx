import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';
import { ReactNode, createElement } from 'react';

interface EmptyStateProps {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
    className?: string;
    size?: 'sm' | 'md' | 'lg';
}

export default function EmptyState({
    title,
    description,
    icon,
    action,
    className,
    size = 'md',
}: EmptyStateProps) {
    const sizeClasses = {
        sm: 'py-6',
        md: 'py-12',
        lg: 'py-16',
    };

    const iconSizes = {
        sm: 'h-8 w-8',
        md: 'h-12 w-12',
        lg: 'h-16 w-16',
    };

    return (
        <div className={cn('flex flex-col items-center justify-center text-center gap-3', sizeClasses[size], className)}>
            {icon && (
                <div className={cn('flex items-center justify-center rounded-full bg-muted/30 text-muted-foreground', iconSizes[size])}>
                    {createElement(icon, { className: cn(iconSizes[size].replace('h-', 'h-').replace('w-', 'w-')) })}
                </div>
            )}
            <div>
                <h3 className="font-semibold text-lg">{title}</h3>
                {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
                {action && <div className="mt-4">{action}</div>}
            </div>
        </div>
    );
}