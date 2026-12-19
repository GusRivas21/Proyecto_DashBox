import { cn } from '@/lib/utils';

type StatusVariant = 
    | 'active' | 'inactive' 
    | 'pending' | 'processing' 
    | 'success' | 'completed' 
    | 'error' | 'failed' | 'cancelled'
    | 'warning' | 'pending_approval'
    | 'default';

interface StatusBadgeProps {
    status: StatusVariant | string;
    label?: string;
    showDot?: boolean;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const statusConfig: Record<StatusVariant, { dot: string; text: string; badge: string }> = {
    active: {
        dot: 'bg-green-500',
        text: 'text-green-700 dark:text-green-400',
        badge: 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400',
    },
    inactive: {
        dot: 'bg-slate-400',
        text: 'text-slate-500 dark:text-slate-400',
        badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
    },
    pending: {
        dot: 'bg-amber-500',
        text: 'text-amber-700 dark:text-amber-400',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400',
    },
    processing: {
        dot: 'bg-blue-500',
        text: 'text-blue-700 dark:text-blue-400',
        badge: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400',
    },
    success: {
        dot: 'bg-green-500',
        text: 'text-green-700 dark:text-green-400',
        badge: 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400',
    },
    completed: {
        dot: 'bg-green-500',
        text: 'text-green-700 dark:text-green-400',
        badge: 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400',
    },
    error: {
        dot: 'bg-red-500',
        text: 'text-red-700 dark:text-red-400',
        badge: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400',
    },
    failed: {
        dot: 'bg-red-500',
        text: 'text-red-700 dark:text-red-400',
        badge: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400',
    },
    cancelled: {
        dot: 'bg-red-500',
        text: 'text-red-700 dark:text-red-400',
        badge: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400',
    },
    warning: {
        dot: 'bg-amber-500',
        text: 'text-amber-700 dark:text-amber-400',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400',
    },
    pending_approval: {
        dot: 'bg-amber-500',
        text: 'text-amber-700 dark:text-amber-400',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400',
    },
    default: {
        dot: 'bg-slate-400',
        text: 'text-slate-500 dark:text-slate-400',
        badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
    },
};

const sizeClasses = {
    sm: { dot: 'h-1.5 w-1.5', badge: 'px-2 py-0.5 text-xs', gap: 'gap-1' },
    md: { dot: 'h-2 w-2', badge: 'px-2.5 py-1 text-xs', gap: 'gap-1.5' },
    lg: { dot: 'h-2.5 w-2.5', badge: 'px-3 py-1 text-sm', gap: 'gap-2' },
};

export function StatusBadge({ 
    status, 
    label, 
    showDot = true, 
    size = 'md', 
    className 
}: StatusBadgeProps) {
    const config = statusConfig[status as StatusVariant] ?? statusConfig.default;
    const sizes = sizeClasses[size];

    const displayLabel = label ?? (typeof status === 'string' ? status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ') : 'Estado');

    return (
        <span className={cn('inline-flex items-center font-medium', className)}>
            {showDot && (
                <span className={cn('rounded-full flex-shrink-0', config.dot, sizes.dot)} />
            )}
            <span className={cn(
                'inline-flex items-center font-medium rounded-full px-2.5 py-0.5 text-xs font-medium',
                config.badge,
                sizes.badge
            )}>
                {displayLabel}
            </span>
        </span>
    );
}

export const STATUS_LABELS: Record<string, string> = {
    active: 'Activo',
    inactive: 'Inactivo',
    pending: 'Pendiente',
    processing: 'Procesando',
    completed: 'Completado',
    delivered: 'Entregado',
    returned: 'Devuelto',
    cancelled: 'Cancelado',
    pending_approval: 'Pendiente aprobación',
    registered: 'Registrado',
    assigned: 'Asignado',
    in_transit: 'En camino',
};

export function getStatusLabel(status: string): string {
    return STATUS_LABELS[status] ?? status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
}