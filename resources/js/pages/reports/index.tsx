import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Download } from 'lucide-react';
import type { SubmitEvent } from 'react';
import { useEffect } from 'react';

import Pagination from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import DataTable, { type Column } from '@/components/ui/data-table';
import { SelectFilter } from '@/components/ui/select-filter';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types/pagination';

const reportViews = {
    deliveries: 'Historial de entregas',
    shipments: 'Reporte de envíos',
} as const;

type ReportView = keyof typeof reportViews;
type Filters = { date_from: string; date_to: string; company_id: string; driver_id: string };
type FilterOption = { id: number; name: string };

type Shipment = {
    code: string;
    company: string | null;
    recipient: string | null;
    driver: string | null;
    zone: string | null;
    status: string;
    status_label: string;
    registered_on: string | null;
    delivered_on: string | null;
};

type PageProps = {
    shipments: Paginated<Shipment> & { total: number };
    view: ReportView;
    zone: string | null;
    canExport: boolean;
    filters: Filters;
    companies: FilterOption[];
    drivers: FilterOption[];
};

function formatDate(value: string | null) {
    return value ? value.split('-').reverse().join('/') : '—';
}

export default function ShipmentReportsIndex() {
    const { shipments, view, zone, canExport, filters, companies, drivers } = usePage<PageProps>().props;
    const { data, setData, get, processing, errors } = useForm<Filters>(filters);
    useEffect(() => {
        setData(filters);
    }, [filters.date_from, filters.date_to, filters.company_id, filters.driver_id, setData, filters]);
    const history = view === 'deliveries';
    const title = reportViews[view];
    const allZones = zone === null;
    const countLabel = history ? 'entrega' : 'envío';

    const submitFilters = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        get('/reports?view=deliveries', { preserveState: true, preserveScroll: true, replace: true });
    };
    const clearFilters = () => {
        setData({ date_from: '', date_to: '', company_id: '', driver_id: '' });
        router.get('/reports', { view: 'deliveries' }, { preserveState: true, preserveScroll: true, replace: true });
    };
    const historyUrl = new URLSearchParams({ view: 'deliveries' });
    Object.entries(filters).forEach(([key, value]) => {
        if (value) historyUrl.set(key, value);
    });
    const exportUrl = new URLSearchParams({ view });
    if (history) {
        Object.entries(filters).forEach(([key, value]) => {
            if (value) exportUrl.set(key, value);
        });
    }

    const columns: Column<Shipment>[] = [
        {
            key: 'code',
            header: 'Envío',
            className: 'whitespace-nowrap font-semibold text-primary',
            render: (s) => s.code,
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
            key: 'driver',
            header: 'Transportista',
            render: (s) => s.driver ?? '—',
        },
        ...(allZones
            ? [
                  {
                      key: 'zone',
                      header: 'Zona',
                      render: (s: Shipment) => s.zone ?? '—',
                  },
              ]
            : []),
        {
            key: 'registered_on',
            header: 'Registrado',
            className: 'whitespace-nowrap tabular-nums text-muted-foreground',
            render: (s) => formatDate(s.registered_on),
        },
        {
            key: 'delivered_on',
            header: 'Entregado',
            className: 'whitespace-nowrap tabular-nums text-muted-foreground',
            render: (s) =>
                s.status === 'delivered' && !s.delivered_on ? (
                    <span className="text-muted-foreground">Sin fecha registrada</span>
                ) : (
                    formatDate(s.delivered_on)
                ),
        },
        {
            key: 'status',
            header: 'Estado',
            render: (s) => (
                <span
                    className={
                        s.status === 'delivered'
                            ? 'inline-flex items-center gap-1.5 rounded-md bg-green-500/10 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400'
                            : 'inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground'
                    }
                >
                    <span
                        className={
                            s.status === 'delivered' ? 'size-1.5 rounded-full bg-green-600' : 'size-1.5 rounded-full bg-muted-foreground'
                        }
                    />
                    {s.status_label}
                </span>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Reportes e historial', href: '/reports' }]}>
            <Head title={title} />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            {allZones ? 'Todas las zonas' : `Zona ${zone}`}
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            {title}<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {history ? 'Consulta los envíos completados y cuándo se entregaron.' : 'Consulta los envíos registrados y su estado actual.'}
                        </p>
                    </div>

                    {canExport && (
                        <Button asChild variant="outline" size="md">
                            <a href={`/reports/export?${exportUrl.toString()}`}>
                                <Download className="size-4 mr-2" aria-hidden="true" />
                                Descargar Excel
                            </a>
                        </Button>
                    )}
                </header>

                {/* Vistas / Pestañas de reporte */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <nav aria-label="Vistas del reporte" className="flex flex-wrap items-center gap-1.5 rounded-xl border bg-muted/60 p-1.5">
                        {Object.entries(reportViews).map(([key, label]) => (
                            <Link
                                key={key}
                                href={key === 'deliveries' ? `/reports?${historyUrl.toString()}` : `/reports?view=${key}`}
                                aria-current={view === key ? 'page' : undefined}
                                className={cn(
                                    'focus-visible:ring-ring rounded-lg px-4 py-2 text-sm font-medium transition-all focus-visible:ring-2 focus-visible:outline-hidden',
                                    view === key
                                        ? 'bg-white text-foreground shadow-sm dark:bg-zinc-800 dark:text-white'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-white/50 dark:hover:bg-zinc-800/50',
                                )}
                            >
                                {label}
                            </Link>
                        ))}
                    </nav>
                </div>

                {/* Sección de resultados con filtros internos */}
                <section aria-label={title} className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="space-y-1 px-6 pt-8 pb-4">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold">{title}</h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {shipments.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {history ? 'Listado de entregas realizadas y sus metadatos.' : 'Listado completo de envíos en curso y su estado.'}
                        </p>
                    </div>

                    {history && (
                        <form onSubmit={submitFilters} className="grid gap-4 px-6 pt-4 pb-6 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
                            <DatePicker
                                label="Desde"
                                value={data.date_from}
                                maxDate={data.date_to || undefined}
                                onChange={(value) => setData('date_from', value)}
                                invalid={!!errors.date_from}
                                error={errors.date_from}
                            />
                            <DatePicker
                                label="Hasta"
                                value={data.date_to}
                                minDate={data.date_from || undefined}
                                onChange={(value) => setData('date_to', value)}
                                invalid={!!errors.date_to}
                                error={errors.date_to}
                            />
                            <SelectFilter
                                id="delivery-company"
                                label="Empresa cliente"
                                value={data.company_id}
                                onValueChange={(value) => setData('company_id', value)}
                            >
                                <option value="">Todas las empresas</option>
                                {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
                            </SelectFilter>
                            <SelectFilter
                                id="delivery-driver"
                                label="Transportista"
                                value={data.driver_id}
                                onValueChange={(value) => setData('driver_id', value)}
                            >
                                <option value="">Todos los transportistas</option>
                                {drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
                            </SelectFilter>
                            <div className="flex flex-wrap gap-2 pt-1">
                                <Button type="submit" disabled={processing} variant="brand">Filtrar</Button>
                                <Button type="button" variant="outline" onClick={clearFilters}>Limpiar</Button>
                            </div>
                        </form>
                    )}

                    <DataTable
                        data={shipments.data}
                        columns={columns}
                        keyExtractor={(shipment) => shipment.code}
                        emptyMessage={history ? 'Todavía no hay entregas realizadas en este historial.' : 'Todavía no hay envíos registrados.'}
                        emptyDescription="Intenta ajustar los filtros de búsqueda o el rango de fechas."
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{shipments.data.length}</strong> de{' '}
                            <strong className="text-foreground">{shipments.total}</strong> {countLabel}
                            {shipments.total === 1 ? '' : 's'}
                        </span>
                        <Pagination page={shipments} />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
