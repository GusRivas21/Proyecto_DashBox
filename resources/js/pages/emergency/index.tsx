import { Head } from '@inertiajs/react';
import { Search } from 'lucide-react';

import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import DataTable, { type Column } from '@/components/ui/data-table';
import { SelectFilter } from '@/components/ui/select-filter';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    zone: string | null;
    recipient: string | null;
    address: string | null;
    status: string;
};

export default function EmergencyShipments({
    shipments,
    filters,
    zone,
    statuses,
    canEdit,
}: {
    shipments: Paginated<Shipment> & { total: number };
    filters: { search: string; status: string };
    zone: string | null;
    statuses: Record<string, string>;
    canEdit: boolean;
}) {
    const { search, setSearch, status, setStatus, hasFilters } = useListFilters('/emergency', filters);

    const columns: Column<Shipment>[] = [
        {
            key: 'code',
            header: 'Envío',
            className: 'whitespace-nowrap font-semibold text-primary',
            render: (shipment) => shipment.code,
        },
        {
            key: 'company',
            header: 'Empresa',
            render: (shipment) => shipment.company ?? '—',
        },
        {
            key: 'recipient',
            header: 'Destinatario',
            render: (shipment) => shipment.recipient ?? '—',
        },
        {
            key: 'address',
            header: 'Dirección de entrega',
            className: 'max-w-80 wrap-anywhere',
            render: (shipment) => shipment.address ?? '—',
        },
        {
            key: 'zone',
            header: 'Zona',
            render: (shipment) => shipment.zone ?? '—',
        },
        {
            key: 'status',
            header: 'Estado',
            render: (shipment) => (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-muted-foreground" />
                    {statuses[shipment.status] ?? shipment.status}
                </span>
            ),
        },
        {
            key: 'actions',
            header: 'Acciones',
            headerClassName: 'w-24',
            render: (shipment) => (
                <RowActions
                    editHref={canEdit ? `/emergency/${shipment.id}/edit` : undefined}
                />
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Edición de emergencia', href: '/emergency' }]}>
            <Head title="Edición de emergencia" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            {zone ? `Zona ${zone}` : 'Todas las zonas'}
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Edición de emergencia<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Busca un envío para corregir sus datos de entrega.
                        </p>
                    </div>
                </header>

                {/* Sección de la tabla y filtros */}
                <section aria-label="Envíos" className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="space-y-1 px-6 pt-8 pb-4">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold">Envíos</h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {shipments.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y edita los envíos que requieren corrección de datos.
                        </p>
                    </div>

                    {/* Filtros internos */}
                    <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-4 pb-6">
                        <div className="relative w-full max-w-sm">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                id="emergency-search"
                                type="search"
                                value={search}
                                maxLength={100}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Código, destinatario o empresa…"
                                aria-label="Buscar envío"
                                className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="w-full sm:w-64 [&_select]:w-full">
                                <SelectFilter
                                    id="emergency-status"
                                    label="Estado"
                                    value={status}
                                    onValueChange={(value) => setStatus(value)}
                                >
                                    <option value="all">Todos</option>
                                    {Object.entries(statuses).map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </SelectFilter>
                            </div>
                        </div>
                    </div>

                    <DataTable
                        data={shipments.data}
                        columns={columns}
                        keyExtractor={(shipment) => shipment.id}
                        emptyMessage={hasFilters ? 'No se encontraron envíos con esos filtros.' : 'Aún no hay envíos registrados.'}
                        emptyDescription="Intenta ajustar los términos de búsqueda o el estado."
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{shipments.data.length}</strong> de{' '}
                            <strong className="text-foreground">{shipments.total}</strong> envíos
                        </span>
                        <Pagination page={shipments} />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
