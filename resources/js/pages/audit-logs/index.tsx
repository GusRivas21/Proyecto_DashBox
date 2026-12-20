import { Head, usePage } from '@inertiajs/react';
import { ChevronDown, Search } from 'lucide-react';

import FlashMessage from '@/components/flash-message';
import Pagination from '@/components/pagination';
import DataTable, { type Column } from '@/components/ui/data-table';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Change = {
    old?: unknown;
    new?: unknown;
    redacted?: boolean;
};

type AuditLog = {
    id: number;
    shipment_id: number | null;
    user: string | null;
    logged_at: string;
    change_description: string;
    changes: Record<string, Change> | null;
};

type PageProps = {
    logs: Paginated<AuditLog> & { total: number };
    filters: {
        search: string;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

const fieldLabels: Record<string, string> = {
    status: 'Estado',
    company_id: 'Empresa',
    contract_id: 'Contrato',
    weight: 'Peso',
    amount: 'Monto',
    shipping_cost: 'Costo de envío',
    driver_id: 'Conductor',
    shipped_at: 'Fecha de envío',
    delivered_at: 'Fecha de entrega',
};

const statusLabels: Record<string, string> = {
    pending: 'Pendiente',
    in_transit: 'En tránsito',
    delivered: 'Entregado',
    cancelled: 'Cancelado',
};

const formatValue = (
    field: string,
    value: unknown
): string => {
    if (value === null || value === undefined) {
        return '—';
    }

    if (field === 'status' && typeof value === 'string') {
        return statusLabels[value] ?? value;
    }

    if (typeof value === 'boolean') {
        return value ? 'Sí' : 'No';
    }

    if (typeof value === 'object') {
        return JSON.stringify(value) ?? '—';
    }

    return String(value);
};

export default function AuditLogsIndex() {
    const { logs, filters, flash } = usePage<PageProps>().props;
    const { search, setSearch, hasFilters } = useListFilters('/audit-logs', filters);

    const columns: Column<AuditLog>[] = [
        {
            key: 'logged_at',
            header: 'Fecha y hora',
            className: 'whitespace-nowrap text-muted-foreground',
            render: (log) => log.logged_at,
        },
        {
            key: 'user',
            header: 'Usuario',
            render: (log) => (
                <div className="font-medium">
                    {log.user ?? 'Sistema / usuario no disponible'}
                </div>
            ),
        },
        {
            key: 'shipment_id',
            header: 'Envío',
            render: (log) =>
                log.shipment_id ? (
                    <span className="font-semibold text-primary">
                        #{log.shipment_id}
                    </span>
                ) : (
                    '—'
                ),
        },
        {
            key: 'change_description',
            header: 'Movimiento',
            render: (log) => log.change_description,
        },
        {
            key: 'changes',
            header: 'Detalles',
            headerClassName: 'w-[240px]',
            render: (log) => {
                const changes = Object.entries(log.changes ?? {});
                return changes.length > 0 ? (
                    <details className="group">
                        <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-primary">
                            Ver cambios
                            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="mt-3 grid gap-3 rounded-lg border bg-muted/30 p-3">
                            {changes.map(([field, change]) => (
                                <div key={field} className="grid gap-1 break-words">
                                    <p className="text-xs font-semibold">
                                        {fieldLabels[field] ?? field}
                                    </p>
                                    {change.redacted ? (
                                        <p className="text-xs text-muted-foreground">
                                            Campo modificado. Valores no almacenados.
                                        </p>
                                    ) : (
                                        <>
                                            <p className="text-xs text-red-600 dark:text-red-400">
                                                Anterior: {formatValue(field, change.old)}
                                            </p>
                                            <p className="text-xs text-green-700 dark:text-green-400">
                                                Nuevo: {formatValue(field, change.new)}
                                            </p>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </details>
                ) : (
                    <span className="text-xs text-muted-foreground">
                        Sin cambios detallados
                    </span>
                );
            },
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Auditoría', href: '/audit-logs' }]}>
            <Head title="Auditoría" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            Monitoreo y seguridad
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Auditoría<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Consulta el historial de movimientos y modificaciones realizadas en los envíos.
                        </p>
                    </div>
                </header>

                <FlashMessage message={flash?.success} type="success" />
                <FlashMessage message={flash?.error} type="error" />

                {/* Directorio / Historial */}
                <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="space-y-1 px-6 pt-8">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold">Historial de movimientos</h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {logs.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y organiza la información de los registros de auditoría y cambios en el sistema.
                        </p>
                    </div>

                    {/* Filtros */}
                    <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6 pb-6">
                        <div className="relative w-full max-w-sm">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                id="search"
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar por usuario, envío o descripción…"
                                aria-label="Buscar movimiento"
                                className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                            />
                        </div>
                    </div>

                    {/* Tabla */}
                    <DataTable
                        data={logs.data}
                        columns={columns}
                        keyExtractor={(log) => log.id}
                        emptyMessage={hasFilters ? 'No se encontraron movimientos con esos filtros.' : 'Aún no hay movimientos registrados.'}
                        emptyDescription={hasFilters ? 'Intenta ajustar los términos de búsqueda.' : 'Los movimientos y cambios en los envíos aparecerán aquí.'}
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{logs.data.length}</strong> de{' '}
                            <strong className="text-foreground">{logs.total}</strong> {logs.total === 1 ? 'movimiento' : 'movimientos'}
                        </span>
                        <Pagination page={logs} />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
