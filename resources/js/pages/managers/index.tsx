import { Head, Link, usePage } from '@inertiajs/react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import useListFilters from '@/hooks/use-list-filters';

type Manager = {
    id: number;
    first_name: string;
    last_name: string;
    national_id: string;
    phone: string | null;
    email: string | null;
    zone: string | null;
    active: boolean;
};

type StatusFilter = 'all' | 'active' | 'inactive';

type PageProps = {
    managers: Paginated<Manager>;
    filters: { search: string; status: StatusFilter };
    flash?: { success?: string | null; error?: string | null };
    auth: { user: { permissions: string[] } | null };
};

export default function ManagersIndex() {
    const { managers, filters, flash, auth } = usePage<PageProps>().props;
    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/managers', filters);
    const permissions = auth.user?.permissions ?? [];
    const canCreate = permissions.includes('managers.create');
    const canUpdate = permissions.includes('managers.edit');
    const canDelete = permissions.includes('managers.delete');
    const canActivate = permissions.includes('managers.activate');

    return (
        <AppLayout breadcrumbs={[{ title: 'Gerentes', href: '/managers' }]}>
            <Head title="Gerentes" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    title="Gerentes"
                    description="Administra las cuentas de gerente y sus zonas asignadas."
                >
                    {canCreate && (
                        <Link href="/managers/create" className="btn-brand">
                            Registrar gerente
                        </Link>
                    )}
                </PageHeader>
                {/* Filtros */}
                <div className="flex flex-wrap gap-4">
                    <div className="grid w-64 gap-1.5">
                        <Label htmlFor="search" className="text-xs">
                            Buscar gerente
                        </Label>
                        <Input
                            id="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Nombre, documento o correo"
                        />
                    </div>

                    <div className="grid w-48 gap-1.5">
                        <Label htmlFor="status" className="text-xs">
                            Estado de cuenta
                        </Label>
                        <select
                            id="status"
                            value={status}
                            onChange={(e) => setStatus(e.target.value as StatusFilter)}
                            className="filter-select"
                        >
                            <option value="all">Todos</option>
                            <option value="active">Activos</option>
                            <option value="inactive">Inactivos</option>
                        </select>
                    </div>
                </div>

                <FlashMessage message={flash?.success} />
                <FlashMessage message={flash?.error} type="error" />

                {/* Tabla */}
                <div className="rounded-xl border bg-card">
                    <h2 className="px-5 py-4 text-sm font-semibold">Gerentes registrados</h2>

                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Gerente</th>
                                    <th>Documento</th>
                                    <th>Correo</th>
                                    <th>Teléfono</th>
                                    <th>Zona asignada</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {managers.data.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="empty">
                                            Aún no hay gerentes registrados.
                                        </td>
                                    </tr>
                                )}

                                {managers.data.map((m) => (
                                    <tr key={m.id}>
                                        <td className="font-semibold">
                                            {m.first_name} {m.last_name}
                                        </td>
                                        <td>{m.national_id}</td>
                                        <td>{m.email ?? '—'}</td>
                                        <td>{m.phone ?? '—'}</td>
                                        <td>{m.zone ?? '—'}</td>
                                        <td className={m.active ? 'text-green-700 dark:text-green-400' : 'text-muted-foreground'}>{m.active ? 'Activo' : 'Inactivo'}</td>
                                        <td>
                                            <RowActions
                                                editHref={
                                                    m.active && canUpdate
                                                        ? `/managers/${m.id}/edit`
                                                        : undefined
                                                }
                                                deleteHref={
                                                    m.active && canDelete
                                                        ? `/managers/${m.id}`
                                                        : undefined
                                                }
                                                activateHref={
                                                    !m.active && canActivate
                                                        ? `/managers/${m.id}/activate`
                                                        : undefined
                                                }
                                                confirmTitle="¿Dar de baja al gerente?"
                                                confirmMessage="Al dar de baja a este gerente, también se desactivará su cuenta de acceso. Su historial se conserva."
                                                confirmButtonText="Confirmar baja"
                                                activateTitle="¿Activar al gerente?"
                                                activateMessage="Al activar a este gerente, también se reactivará su cuenta y podrá volver a ingresar a la plataforma."
                                                activateButtonText="Confirmar activación"
                                            />
                                        </td>
                                    </tr>
                                ))}
                                {managers.data.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="empty">
                                            {hasFilters
                                                ? 'No se encontraron gerentes con esos filtros.'
                                                : 'Aún no hay gerentes registrados.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination page={managers} />
                </div>
            </div>
        </AppLayout>
    );
}
