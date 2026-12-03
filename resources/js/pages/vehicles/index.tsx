import { Head, Link, usePage } from '@inertiajs/react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Vehicle = { id: number; plate: string; brand: string; model: string; year: number; capacity: string; status: string; manager: string | null; can_deactivate: boolean };
type Props = { vehicles: Paginated<Vehicle>; filters: { search: string }; flash?: { success?: string | null; error?: string | null }; auth: { user: { permissions: string[] } | null } };

export default function VehiclesIndex() {
    const { vehicles, filters, flash, auth } = usePage<Props>().props;
    const { search, setSearch, hasFilters } = useListFilters('/vehicles', filters);
    const canCreate = auth.user?.permissions.includes('vehicles.create') ?? false;
    const canEdit = auth.user?.permissions.includes('vehicles.edit') ?? false;
    const canDelete = auth.user?.permissions.includes('vehicles.delete') ?? false;

    return <AppLayout breadcrumbs={[{ title: 'Vehículos', href: '/vehicles' }]}>
        <Head title="Vehículos" />
        <div className="flex flex-col gap-6 p-6 lg:p-8">
            <PageHeader title="Vehículos" description="Administrá los camiones disponibles para la flota.">
                {canCreate && <Link href="/vehicles/create" className="btn-brand inline-flex h-10 items-center justify-center px-4">Registrar camión</Link>}
            </PageHeader>
            <FlashMessage message={flash?.success} type="success" />
            <FlashMessage message={flash?.error} type="error" />
            <div className="grid w-full max-w-sm gap-1.5">
                <Label htmlFor="vehicle-search" className="text-xs">Buscar vehículo</Label>
                <Input id="vehicle-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Placa, marca o modelo" />
            </div>
            <section className="bg-card min-w-0 overflow-hidden rounded-xl border" aria-labelledby="vehicle-list-heading">
                <h2 id="vehicle-list-heading" className="px-5 py-4 text-sm font-semibold">Flota registrada</h2>
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead><tr><th>Vehículo</th><th>Placa</th><th>Año</th><th>Capacidad</th><th>Estado</th><th>Gerente</th><th>Acciones</th></tr></thead>
                        <tbody>
                            {vehicles.data.length === 0 && <tr><td colSpan={7} className="empty">{hasFilters ? 'No se encontraron vehículos con esa búsqueda.' : 'Aún no hay camiones registrados.'}</td></tr>}
                            {vehicles.data.map((vehicle) => <tr key={vehicle.id}>
                                <td><div className="font-semibold">{vehicle.brand} {vehicle.model}</div></td>
                                <td>{vehicle.plate}</td><td>{vehicle.year}</td><td>{Number(vehicle.capacity).toLocaleString('es-SV')} kg</td>
                                <td><span className={vehicle.status === 'available' ? 'text-green-700 dark:text-green-400' : 'text-muted-foreground'}>{vehicle.status === 'available' ? 'Disponible' : vehicle.status === 'assigned' ? 'Asignado' : 'En mantenimiento'}</span></td>
                                <td>{vehicle.manager ?? '—'}</td>
                                <td><RowActions
                                    editHref={canEdit ? `/vehicles/${vehicle.id}/edit` : undefined}
                                    deleteHref={canDelete ? `/vehicles/${vehicle.id}` : undefined}
                                    deleteDisabled={!vehicle.can_deactivate}
                                    deleteDisabledReason="Está asignado a un transportista y no se puede dar de baja."
                                    deleteIcon="truck"
                                    confirmTitle="¿Dar de baja este vehículo?"
                                    confirmMessage="El vehículo se retirará de la flota visible, pero sus datos e historial se conservarán."
                                    confirmButtonText="Dar de baja"
                                /></td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>
                <Pagination page={vehicles} />
            </section>
            <p className="text-muted-foreground text-sm">Dar de baja un vehículo lo oculta de la flota, pero conserva su información. Los vehículos asignados a transportistas no se pueden dar de baja.</p>
        </div>
    </AppLayout>;
}
