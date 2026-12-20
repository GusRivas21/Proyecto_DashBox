import { Head, Link, usePage } from '@inertiajs/react';
import { MapPin, Search } from 'lucide-react';

import FlashMessage from '@/components/flash-message';
import Pagination from '@/components/pagination';
import DataTable, { type Column } from '@/components/ui/data-table';
import { SelectFilter } from '@/components/ui/select-filter';
import { Button } from '@/components/ui/button';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    recipient: string | null;
    district: string | null;
};

type CompanyOption = {
    id: number;
    name: string;
};

type PageProps = {
    shipments: Paginated<Shipment>;
    filters: { search: string; company: string };
    zone: string | null;
    companies: CompanyOption[];
    flash?: {
        success?: string | null;
        error?: string | null;
    };
    auth: { user: { permissions: string[] } | null };
};

export default function UnassignedShipmentsIndex() {
    const { shipments, filters, zone, companies, flash, auth } = usePage<PageProps>().props;
    const permissions = auth.user?.permissions ?? [];
    const canAssign = permissions.includes('shipments.assign');

    const {
        search,
        setSearch,
        status: company,
        setStatus: setCompany,
        hasFilters,
    } = useListFilters(
        '/unassigned-shipments',
        { search: filters.search, status: filters.company },
        'company',
    );

    const columns: Column<Shipment>[] = [
        {
            key: 'code',
            header: 'Envío',
            render: (s) => <div className="font-semibold">{s.code}</div>,
        },
        {
            key: 'company',
            header: 'Empresa',
            render: (s) => s.company ?? '—',
        },
        {
            key: 'recipient',
            header: 'Destinatario',
            render: (s) => s.recipient ?? '—',
        },
        {
            key: 'district',
            header: 'Distrito',
            render: (s) => (
                <div className="flex items-center gap-1.5 text-sm">
                    <MapPin className="size-3.5 text-muted-foreground" />
                    {s.district ?? '—'}
                </div>
            ),
        },
        {
            key: 'status',
            header: 'Estado',
            render: () => (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                    <span className="size-1.5 rounded-full bg-amber-600" />
                    Pendiente
                </span>
            ),
        },
        {
            key: 'actions',
            header: 'Acciones',
            headerClassName: 'w-24',
            render: (s) =>
                canAssign ? (
                    <Button asChild variant="brand" size="sm">
                        <Link href={`/unassigned-shipments/${s.id}/assign`}>
                            Asignar
                        </Link>
                    </Button>
                ) : (
                    '—'
                ),
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Envíos pendientes', href: '/unassigned-shipments' }]}>
            <Head title="Envíos pendientes" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            {zone ? `Zona ${zone}` : 'Mi zona'}
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Envíos pendientes<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Selecciona un envío pendiente para asignarlo.
                        </p>
                    </div>
                </header>

                <FlashMessage message={flash?.success} type="success" />
                <FlashMessage message={flash?.error} type="error" />

                {/* Directorio */}
                <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="space-y-1 px-6 pt-8">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold">
                                {zone ? `Pendientes de ${zone}` : 'Envíos pendientes'}
                            </h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {shipments.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y asigna los envíos pendientes de tu zona.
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
                                placeholder="Código o destinatario…"
                                aria-label="Buscar envío por código o destinatario"
                                className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                            />
                        </div>

                        <div className="w-full sm:w-64 [&_select]:w-full">
                            <SelectFilter
                                id="company"
                                label="Empresa"
                                value={company}
                                onValueChange={(value) => setCompany(value)}
                            >
                                <option value="all">Todas en mi zona</option>
                                {companies.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </SelectFilter>
                        </div>
                    </div>

                    {/* Tabla */}
                    <DataTable
                        data={shipments.data}
                        columns={columns}
                        keyExtractor={(s) => s.id}
                        emptyMessage={
                            hasFilters ? 'No se encontraron envíos con esos filtros.' : 'No hay envíos pendientes de asignación.'
                        }
                        emptyDescription={hasFilters ? 'Intenta ajustar los términos de búsqueda.' : 'Todos los envíos han sido asignados.'}
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{shipments.data.length}</strong> de{' '}
                            <strong className="text-foreground">{shipments.total}</strong> {shipments.total === 1 ? 'envío' : 'envíos'}
                        </span>
                        <Pagination page={shipments} />
                    </div>
                </section>


            </div>
        </AppLayout>
    );
}
