import { Head, Link, usePage } from '@inertiajs/react';
import { Mail, MapPin, Phone, Plus, Search } from 'lucide-react';

import FlashMessage from '@/components/flash-message';
import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import { Button } from '@/components/ui/button';
import DataTable, { type Column } from '@/components/ui/data-table';
import { SelectFilter } from '@/components/ui/select-filter';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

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
    managers: Paginated<Manager> & { total: number };
    filters: { search: string; status: StatusFilter };
    flash?: { success?: string | null; error?: string | null };
    auth: { user: { permissions: string[] } | null };
};

function initials(name: string) {
    return name
        .split(' ')
        .filter((w) => w.length > 2 || /^[A-Z]/.test(w))
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase())
        .join('');
}

export default function ManagersIndex() {
    const { managers, filters, flash, auth } = usePage<PageProps>().props;
    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/managers', filters);
    const permissions = auth.user?.permissions ?? [];
    const canCreate = permissions.includes('managers.create');
    const canUpdate = permissions.includes('managers.edit');
    const canDelete = permissions.includes('managers.delete');
    const canActivate = permissions.includes('managers.activate');

    const columns: Column<Manager>[] = [
        {
            key: 'manager',
            header: 'Gerente',
            render: (m) => {
                const fullName = `${m.first_name} ${m.last_name}`;
                return (
                    <div className="flex items-center gap-3">
                        <div>
                            <div className="font-semibold">{fullName}</div>
                            <div className="text-xs text-muted-foreground">NIT/Doc: {m.national_id}</div>
                        </div>
                    </div>
                );
            },
        },
        {
            key: 'contact',
            header: 'Contacto',
            render: (m) => (
                <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                        <Mail className="size-3.5 text-muted-foreground" />
                        {m.email ?? '—'}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="size-3.5" />
                        {m.phone ?? '—'}
                    </div>
                </div>
            ),
        },
        {
            key: 'zone',
            header: 'Zona asignada',
            render: (m) =>
                m.zone ? (
                    <div className="flex items-center gap-2">
                        <MapPin className="size-3.5 text-muted-foreground" />
                        <span className="text-sm font-medium">{m.zone}</span>
                    </div>
                ) : (
                    <span className="text-muted-foreground">—</span>
                ),
        },
        {
            key: 'active',
            header: 'Estado',
            render: (m) => (
                <span
                    className={
                        m.active
                            ? 'inline-flex items-center gap-1.5 rounded-md bg-green-500/10 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400'
                            : 'inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground'
                    }
                >
                    <span
                        className={
                            m.active ? 'size-1.5 rounded-full bg-green-600' : 'size-1.5 rounded-full bg-muted-foreground'
                        }
                    />
                    {m.active ? 'Activo' : 'Inactivo'}
                </span>
            ),
        },
        {
            key: 'actions',
            header: 'Acciones',
            headerClassName: 'w-24',
            render: (m) => (
                <RowActions
                    editHref={m.active && canUpdate ? `/managers/${m.id}/edit` : undefined}
                    deleteHref={m.active && canDelete ? `/managers/${m.id}` : undefined}
                    activateHref={!m.active && canActivate ? `/managers/${m.id}/activate` : undefined}
                    confirmTitle="¿Dar de baja al gerente?"
                    confirmMessage="Al dar de baja a este gerente, también se desactivará su cuenta de acceso. Su historial se conserva."
                    confirmButtonText="Confirmar baja"
                    activateTitle="¿Activar al gerente?"
                    activateMessage="Al activar a este gerente, también se reactivará su cuenta y podrá volver a ingresar a la plataforma."
                    activateButtonText="Confirmar activación"
                />
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Gerentes', href: '/managers' }]}>
            <Head title="Gerentes" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            Gestión de personal
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Gerentes<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Administra las cuentas de gerente y sus zonas asignadas.
                        </p>
                    </div>

                    {canCreate && (
                        <Button asChild variant="brand" size="md">
                            <Link href="/managers/create">
                                Registrar gerente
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
                            <h2 className="text-base font-semibold">Directorio de gerentes</h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {managers.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y administra la información de los gerentes y su cobertura.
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
                                placeholder="Buscar por nombre, documento o correo…"
                                aria-label="Buscar gerente por nombre, documento o correo"
                                className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                            />
                        </div>

                        <div className="w-full sm:w-64 [&_select]:w-full">
                            <SelectFilter
                                id="status"
                                label="Estado de cuenta"
                                value={status}
                                onValueChange={(value) => setStatus(value as StatusFilter)}
                            >
                                <option value="all">Todos</option>
                                <option value="active">Activos</option>
                                <option value="inactive">Inactivos</option>
                            </SelectFilter>
                        </div>
                    </div>

                    {/* Tabla */}
                    <DataTable
                        data={managers.data}
                        columns={columns}
                        keyExtractor={(m) => m.id}
                        emptyMessage={hasFilters ? 'No se encontraron gerentes con esos filtros.' : 'Aún no hay gerentes registrados.'}
                        emptyDescription={hasFilters ? 'Intenta ajustar los filtros de búsqueda.' : 'Registra tu primer gerente para comenzar.'}
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{managers.data.length}</strong> de{' '}
                            <strong className="text-foreground">{managers.total}</strong> gerentes
                        </span>
                        <Pagination page={managers} />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
