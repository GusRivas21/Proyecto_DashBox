import { Head, Link, usePage } from '@inertiajs/react';
import { Mail, MapPin, Phone, Plus, Search } from 'lucide-react';

import FlashMessage from '@/components/flash-message';
import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import DataTable, { type Column } from '@/components/ui/data-table';
import { SelectFilter } from '@/components/ui/select-filter';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';
import { Button } from '@/components/ui/button';

type Company = {
    id: number;
    name: string;
    legal_name: string;
    tax_id: string;
    phone: string;
    active: boolean;

    user: {
        name: string;
        email: string;
    } | null;

    zone: {
        department: string;
        district: string;
    } | null;
};

type StatusFilter = 'all' | 'active' | 'inactive';

type PageProps = {
    companies: Paginated<Company>;
    filters: { search: string; status: StatusFilter };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
    auth: { user: { permissions: string[] } | null };
};

export default function CompaniesIndex() {
    const { companies, filters, flash, auth } = usePage<PageProps>().props;
    const permissions = auth.user?.permissions ?? [];
    const canCreate = permissions.includes('companies.create');
    const canUpdate = permissions.includes('companies.edit');
    const canDeactivate = permissions.includes('companies.deactivate');
    const canActivate = permissions.includes('companies.activate');
    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/companies', filters);

    const columns: Column<Company>[] = [
        {
            key: 'name',
            header: 'Empresa',
            render: (c) => (
                <div>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.legal_name}</div>
                </div>
            ),
        },
        {
            key: 'tax_id',
            header: 'NIT',
            className: 'text-muted-foreground',
        },
        {
            key: 'contact',
            header: 'Contacto',
            render: (c) => (
                <>
                    <div className="flex items-center gap-2 text-sm">
                        <Mail className="size-3.5 text-muted-foreground" />
                        {c.user?.email ?? '—'}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="size-3.5" />
                        {c.phone}
                    </div>
                </>
            ),
        },
        {
            key: 'zone',
            header: 'Ubicación',
            render: (c) =>
                c.zone ? (
                    <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 size-3.5 text-muted-foreground" />
                        <div>
                            <div className="text-sm font-medium">{c.zone.district}</div>
                            <div className="text-xs text-muted-foreground">{c.zone.department}</div>
                        </div>
                    </div>
                ) : (
                    '—'
                ),
        },
        {
            key: 'active',
            header: 'Estado',
            render: (c) => (
                <span
                    className={
                        c.active
                            ? 'inline-flex items-center gap-1.5 rounded-md bg-green-500/10 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400'
                            : 'inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground'
                    }
                >
                    <span
                        className={
                            c.active ? 'size-1.5 rounded-full bg-green-600' : 'size-1.5 rounded-full bg-muted-foreground'
                        }
                    />
                    {c.active ? 'Activa' : 'Inactiva'}
                </span>
            ),
        },
        {
            key: 'actions',
            header: 'Acciones',
            headerClassName: 'w-24',
            render: (c) => (
                <RowActions
                    editHref={c.active && canUpdate ? `/companies/${c.id}/edit` : undefined}
                    deleteHref={c.active && canDeactivate ? `/companies/${c.id}` : undefined}
                    activateHref={!c.active && canActivate ? `/companies/${c.id}/activate` : undefined}
                    confirmTitle="¿Dar de baja a la empresa?"
                    confirmMessage="Al dar de baja esta empresa, también se desactivará la cuenta de su usuario asociado. Sus contratos, destinatarios y envíos se conservarán. No se eliminará el historial."
                    confirmButtonText="Confirmar baja"
                    activateTitle="¿Activar la empresa?"
                    activateMessage="Al activar esta empresa, también se reactivará la cuenta de su usuario asociado y podrá volver a ingresar a la plataforma. Sus contratos, destinatarios y envíos se mantienen como estaban."
                    activateButtonText="Confirmar activación"
                />
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Empresas', href: '/companies' }]}>
            <Head title="Empresas" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            Administración general
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Empresas<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Administra empresas clientes, sus cuentas y su distrito.
                        </p>
                    </div>
                    {canCreate && (
                        <Button asChild variant="brand" size="md">
                            <Link href="/companies/create">
                                Registrar empresa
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
                            <h2 className="text-base font-semibold">Directorio de empresas</h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {companies.data.length}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y organiza la información de tus clientes.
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
                                placeholder="Buscar por nombre o NIT…"
                                aria-label="Buscar empresa por nombre o NIT"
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
                                <option value="all">Todas</option>
                                <option value="active">Activas</option>
                                <option value="inactive">Inactivas</option>
                            </SelectFilter>
                        </div>
                    </div>

                    {/* Tabla (sin borde propio: ya está dentro de la tarjeta) */}
                    <DataTable
                        data={companies.data}
                        columns={columns}
                        keyExtractor={(c) => c.id}
                        emptyMessage={
                            hasFilters ? 'No se encontraron empresas con esos filtros.' : 'Tu próximo cliente empieza aquí.'
                        }
                        emptyDescription={hasFilters ? undefined : 'Aún no hay empresas registradas.'}
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{companies.data.length}</strong>{' '}
                            {companies.data.length === 1 ? 'empresa' : 'empresas'}
                        </span>
                        <Pagination page={companies} />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}