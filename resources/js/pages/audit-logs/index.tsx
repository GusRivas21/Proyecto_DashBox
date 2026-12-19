
import { Head, router } from '@inertiajs/react';
import { ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Change = {
    old?: unknown;
    new?: unknown;
    before?: unknown;
    after?: unknown;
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

type Props = {
    logs: Paginated<AuditLog>;
    filters: {
        search: string;
    };
};

const fieldLabels: Record<string, string> = {
    status: 'Estado',
    recipient: 'Destinatario',
    address: 'Dirección de entrega',
    size: 'Tamaño del paquete',
    cargo_type: 'Tipo de carga',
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
    registered: 'Pendiente',
    assigned: 'Asignado',
    in_transit: 'En tránsito',
    delivered: 'Entregado',
    returned: 'Devuelto',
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

export default function AuditLogsIndex({
    logs,
    filters,
}: Props) {
    const [search, setSearch] = useState(filters.search);

    const submit = (e: FormEvent) => {
        e.preventDefault();

        router.get(
            '/audit-logs',
            { search: search.trim() },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const clearFilters = () => {
        setSearch('');

        router.get(
            '/audit-logs',
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Auditoría',
                    href: '/audit-logs',
                },
            ]}
        >
            <Head title="Auditoría" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">

                {/* Encabezado */}
                <PageHeader
                    title="Auditoría"
                    description="Consulta el historial de movimientos y modificaciones realizadas en los envíos."
                />

                {/* Filtros */}
                <form
                    onSubmit={submit}
                    className="flex flex-wrap items-end gap-4"
                >
                    <div className="grid w-full gap-1.5 sm:w-80">
                        <Label
                            htmlFor="search"
                            className="text-xs"
                        >
                            Buscar movimiento
                        </Label>

                        <Input
                            id="search"
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            placeholder="Usuario, envío o descripción"
                        />
                    </div>

                    <Button
                        type="submit"
                        className="bg-[#1B6272] text-white hover:bg-[#164E5B]"
                    >
                        <Search className="h-4 w-4" />
                        Buscar
                    </Button>

                    {filters.search && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={clearFilters}
                        >
                            Limpiar filtros
                        </Button>
                    )}
                </form>

                {/* Tabla */}
                <div className="rounded-xl border bg-card">

                    <h2 className="px-5 py-4 text-sm font-semibold">
                        Historial de movimientos
                    </h2>

                    <div className="overflow-x-auto">
                        <table className="data-table">

                            <thead>
                                <tr>
                                    <th>Fecha y hora</th>
                                    <th>Usuario</th>
                                    <th>Envío</th>
                                    <th>Movimiento</th>
                                    <th>Detalles</th>
                                </tr>
                            </thead>

                            <tbody>
                                {logs.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="empty"
                                        >
                                            {filters.search
                                                ? 'No se encontraron movimientos con esa búsqueda.'
                                                : 'Aún no hay movimientos registrados.'}
                                        </td>
                                    </tr>
                                )}

                                {logs.data.map((log) => {
                                    const changes = Object.entries(
                                        log.changes ?? {}
                                    );

                                    return (
                                        <tr key={log.id}>

                                            {/* Fecha */}
                                            <td className="whitespace-nowrap">
                                                {log.logged_at}
                                            </td>

                                            {/* Usuario */}
                                            <td>
                                                <div className="font-medium">
                                                    {log.user ??
                                                        'Sistema / usuario no disponible'}
                                                </div>
                                            </td>

                                            {/* Envío */}
                                            <td>
                                                {log.shipment_id ? (
                                                    <span className="font-semibold text-[#1B6272] dark:text-[#A9C6D3]">
                                                        #{log.shipment_id}
                                                    </span>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>

                                            {/* Movimiento */}
                                            <td>
                                                {log.change_description}
                                            </td>

                                            {/* Detalles */}
                                            <td className="min-w-[180px]">
                                                {changes.length > 0 ? (
                                                    <details className="group">

                                                        <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-[#1B6272] dark:text-[#A9C6D3]">
                                                            Ver cambios

                                                            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                                                        </summary>

                                                        <div className="mt-3 grid gap-3 rounded-lg border bg-muted/30 p-3">

                                                            {changes.map(
                                                                ([field, change]) => (
                                                                    <div
                                                                        key={field}
                                                                        className="grid gap-1 break-words"
                                                                    >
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
                                                                                    Anterior: {formatValue(field, 'before' in change ? change.before : change.old)}
                                                                                </p>

                                                                                <p className="text-xs text-green-700 dark:text-green-400">
                                                                                    Nuevo: {formatValue(field, 'after' in change ? change.after : change.new)}
                                                                                </p>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>
                                                    </details>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">
                                                        Sin cambios detallados
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <Pagination page={logs} />
                </div>
            </div>
        </AppLayout>
    );
}
