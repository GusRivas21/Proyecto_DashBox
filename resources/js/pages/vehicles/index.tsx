import { Head, Link, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';

import FlashMessage from '@/components/flash-message';
import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import { Button } from '@/components/ui/button';
import DataTable, { type Column } from '@/components/ui/data-table';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Vehicle = {
    id: number;
    plate: string;
    brand: string;
    model: string;
    year: number;
    capacity: string;
    status: string;
    manager: string | null;
    can_deactivate: boolean;
};

type PageProps = {
    vehicles: Paginated<Vehicle>;
    filters: { search: string };
    flash?: { success?: string | null; error?: string | null };
    auth: { user: { permissions: string[] } | null };
};

export default function VehiclesIndex() {
    const { vehicles, filters, flash, auth } = usePage<PageProps>().props;
    const { search, setSearch, hasFilters } = useListFilters('/vehicles', filters);
    const canCreate = auth.user?.permissions.includes('vehicles.create') ?? false;
    const canEdit = auth.user?.permissions.includes('vehicles.edit') ?? false;
    const canDelete = auth.user?.permissions.includes('vehicles.delete') ?? false;

    const columns: Column<Vehicle>[] = [
        {
            key: 'vehicle',
            header: 'Vehículo',
            render: (v) => (
                <div>
                    <div className="font-semibold">{v.brand} {v.model}</div>
                    <div className="text-xs text-muted-foreground">Año {v.year}</div>
                </div>
            ),
        },
        {
            key: 'plate',
            header: 'Placa',
            className: 'font-semibold text-primary',
            render: (v) => v.plate,
        },
        {
            key: 'capacity',
            header: 'Capacidad',
            className: 'whitespace-nowrap',
            render: (v) => `${Number(v.capacity).toLocaleString('es-SV')} kg`,
        },
        {
            key: 'status',
            header: 'Estado',
            render: (v) => {
                const statusConfig: Record<string, { label: string; bg: string; dot: string }> = {
                    available: { label: 'Disponible', bg: 'bg-green-500/10 text-green-700 dark:text-green-400', dot: 'bg-green-600' },
                    assigned: { label: 'Asignado', bg: 'bg-blue-500/10 text-blue-700 dark:text-blue-400', dot: 'bg-blue-600' },
                    maintenance: { label: 'En mantenimiento', bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-400', dot: 'bg-amber-600' },
                };
                const config = statusConfig[v.status] ?? { label: v.status, bg: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' };
                return (
                    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${config.bg}`}>
                        <span className={`size-1.5 rounded-full ${config.dot}`} />
                        {config.label}
                    </span>
                );
            },
        },
        {
            key: 'manager',
            header: 'Gerente',
            render: (v) => v.manager ?? '—',
        },
        {
            key: 'actions',
            header: 'Acciones',
            headerClassName: 'w-24',
            render: (v) => (
                    <RowActions
                    editHref={canEdit ? `/vehicles/${v.id}/edit` : undefined}
                    deleteHref={canDelete ? `/vehicles/${v.id}` : undefined}
                    deleteDisabled={!v.can_deactivate}
                    deleteDisabledReason="Está asignado a un transportista y no se puede dar de baja."
                    confirmTitle="¿Dar de baja este vehículo?"
                    confirmMessage="El vehículo se retirará de la flota visible, pero sus datos e historial se conservarán."
                    confirmButtonText="Dar de baja"
                />
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Vehículos', href: '/vehicles' }]}>
            <Head title="Vehículos" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            Gestión de flota
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Vehículos<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Administrá los camiones disponibles para la flota y su asignación.
                        </p>
                    </div>

                    {canCreate && (
                        <Button asChild variant="brand" size="md">
                            <Link href="/vehicles/create">
                                Registrar camión
                            </Link>
                        </Button>
                    )}
                </header>

                <FlashMessage message={flash?.success} type="success" />
                <FlashMessage message={flash?.error} type="error" />

                {/* Directorio */}
                <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="space-y-1 px-6 pt-8">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold">Flota registrada</h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {vehicles.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y organiza la información de los camiones de la flota.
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
                                placeholder="Placa, marca o modelo…"
                                aria-label="Buscar vehículo por placa, marca o modelo"
                                className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                            />
                        </div>
                    </div>

                    {/* Tabla */}
                    <DataTable
                        data={vehicles.data}
                        columns={columns}
                        keyExtractor={(v) => v.id}
                        emptyMessage={hasFilters ? 'No se encontraron vehículos con esos filtros.' : 'Aún no hay camiones registrados.'}
                        emptyDescription={hasFilters ? 'Intenta ajustar los términos de búsqueda.' : 'Crea tu primer camión para comenzar.'}
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{vehicles.data.length}</strong> de{' '}
                            <strong className="text-foreground">{vehicles.total}</strong> {vehicles.total === 1 ? 'vehículo' : 'vehículos'}
                        </span>
                        <Pagination page={vehicles} />
                    </div>
                </section>

                <p className="text-xs text-muted-foreground">
                    Dar de baja un vehículo lo oculta de la flota, pero conserva su información. Los vehículos asignados a transportistas no se pueden dar de baja.
                </p>
            </div>
        </AppLayout>
    );
}
