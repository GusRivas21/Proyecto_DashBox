import { Head, Link, usePage } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useMemo } from 'react';

import FlashMessage from '@/components/flash-message';
import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import { Button } from '@/components/ui/button';
import DataTable, { type Column } from '@/components/ui/data-table';
import { SelectFilter } from '@/components/ui/select-filter';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

export type State = 'active' | 'expired' | 'cancelled';
export type DisplayState = State | 'pending';
export type StatusFilter = 'all' | DisplayState;

export type PaymentFrequency = 'single' | 'monthly' | 'quarterly' | 'annual';

export type Contract = {
    id: number;
    contract_number: string;
    title: string;
    company: string | null;
    tax_id: string | null;
    start_date: string;
    end_date: string;
    amount: string;
    payment_frequency: PaymentFrequency;
    status: State;
    is_pending: boolean;
    can_edit: boolean;
    can_delete: boolean;
    can_cancel: boolean;
};

export type PageProps = {
    contracts: Paginated<Contract> & { total: number };
    filters: { search: string; status: StatusFilter };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
    auth: { user: { permissions: string[] } | null };
};

export default function ContractsIndex() {
    const { contracts, filters, flash, auth } = usePage<PageProps>().props;

    const permissions = auth.user?.permissions ?? [];
    const permFlags = useMemo(() => ({
        canCreate: permissions.includes('contracts.create'),
        canUpdate: permissions.includes('contracts.update'),
        canDelete: permissions.includes('contracts.delete'),
        canCancel: permissions.includes('contracts.cancel'),
    }), [permissions]);

    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/contracts', filters);

    const columns: Column<Contract>[] = [
        {
            key: 'contract_number',
            header: 'Contrato',
            className: 'min-w-[180px]',
            render: (c) => (
                <div>
                    <div className="font-semibold text-primary">{c.contract_number}</div>
                    <div className="text-xs text-muted-foreground">{c.title}</div>
                </div>
            ),
        },
        {
            key: 'company',
            header: 'Empresa',
            className: 'min-w-[180px]',
            render: (c) => (
                <div>
                    <div className="font-semibold">{c.company ?? '—'}</div>
                    <div className="text-xs text-muted-foreground">{c.tax_id ?? '—'}</div>
                </div>
            ),
        },
        {
            key: 'start_date',
            header: 'Inicio',
            className: 'whitespace-nowrap text-muted-foreground',
            render: (c) => c.start_date,
        },
        {
            key: 'end_date',
            header: 'Vencimiento',
            className: 'whitespace-nowrap text-muted-foreground',
            render: (c) => c.end_date,
        },
        {
            key: 'amount',
            header: 'Monto total',
            className: 'whitespace-nowrap font-medium',
            render: (c) => c.amount,
        },
        {
            key: 'payment_frequency',
            header: 'Frecuencia',
            className: 'whitespace-nowrap text-muted-foreground',
            render: (c) => {
                const freqLabels: Record<string, string> = {
                    single: 'Pago único',
                    monthly: 'Mensual',
                    quarterly: 'Trimestral',
                    annual: 'Anual',
                };
                return freqLabels[c.payment_frequency] ?? c.payment_frequency;
            },
        },
        {
            key: 'status',
            header: 'Estado',
            render: (c) => {
                const displayStatus = c.is_pending ? 'pending' : c.status;
                const stateLabel: Record<string, string> = {
                    pending: 'Pendiente',
                    active: 'Vigente',
                    expired: 'Vencido',
                    cancelled: 'Cancelado',
                };
                const stateConfig: Record<string, { bg: string; dot: string }> = {
                    pending: { bg: 'bg-blue-500/10 text-blue-700 dark:text-blue-400', dot: 'bg-blue-600' },
                    active: { bg: 'bg-green-500/10 text-green-700 dark:text-green-400', dot: 'bg-green-600' },
                    expired: { bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-400', dot: 'bg-amber-600' },
                    cancelled: { bg: 'bg-red-500/10 text-red-700 dark:text-red-400', dot: 'bg-red-600' },
                };
                const config = stateConfig[displayStatus] ?? { bg: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' };
                return (
                    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${config.bg}`}>
                        <span className={`size-1.5 rounded-full ${config.dot}`} />
                        {stateLabel[displayStatus] ?? displayStatus}
                    </span>
                );
            },
        },
        {
            key: 'actions',
            header: 'Acciones',
            headerClassName: 'w-24',
            render: (c) => {
                const showEdit = permFlags.canUpdate && c.can_edit;
                const showDelete = permFlags.canDelete && c.can_delete;
                const showCancel = permFlags.canCancel && c.can_cancel;
                const hasActions = showEdit || showDelete || showCancel;

                if (!hasActions) {
                    return <span className="text-xs text-muted-foreground">Sin acciones</span>;
                }

                return (
                    <RowActions
                        editHref={showEdit ? `/contracts/${c.id}/edit` : undefined}
                        deleteHref={showDelete ? `/contracts/${c.id}` : undefined}
                        cancelHref={showCancel ? `/contracts/${c.id}/cancel` : undefined}
                        confirmTitle="¿Eliminar contrato?"
                        confirmMessage={`¿Estás seguro de que deseas eliminar el contrato ${c.contract_number}? El registro dejará de aparecer en el listado.`}
                        confirmButtonText="Eliminar contrato"
                        cancelTitle="¿Cancelar contrato?"
                        cancelMessage={`¿Estás seguro de que deseas cancelar el contrato ${c.contract_number}? El contrato permanecerá registrado, pero su estado cambiará a cancelado. Esta acción no podrá revertirse desde el módulo.`}
                        cancelButtonText="Cancelar contrato"
                    />
                );
            },
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Contratos', href: '/contracts' }]}>
            <Head title="Contratos" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            Gestión comercial
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Contratos<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Administra los contratos comerciales, sus condiciones económicas y períodos de vigencia.
                        </p>
                    </div>

                    {permFlags.canCreate && (
                        <Button asChild variant="brand" size="md">
                            <Link href="/contracts/create">
                                <Plus className="size-4 mr-2" />
                                Registrar contrato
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
                            <h2 className="text-base font-semibold">Directorio de contratos</h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {contracts.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y organiza todos los contratos comerciales vigentes y pasados.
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
                                placeholder="Buscar por título, empresa o NIT…"
                                aria-label="Buscar contrato por título, empresa o NIT"
                                className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                            />
                        </div>

                        <div className="w-full sm:w-64 [&_select]:w-full">
                            <SelectFilter
                                id="status"
                                label="Estado"
                                value={status}
                                onValueChange={(value) => setStatus(value as StatusFilter)}
                            >
                                <option value="all">Todos</option>
                                <option value="pending">Pendientes de inicio</option>
                                <option value="active">Vigentes</option>
                                <option value="expired">Vencidos</option>
                                <option value="cancelled">Cancelados</option>
                            </SelectFilter>
                        </div>
                    </div>

                    {/* Tabla */}
                    <DataTable
                        data={contracts.data}
                        columns={columns}
                        keyExtractor={(c) => c.id}
                        emptyMessage={hasFilters ? 'No se encontraron contratos con esos filtros.' : 'Aún no hay contratos registrados.'}
                        emptyDescription={hasFilters ? 'Intenta ajustar los filtros de búsqueda.' : 'Crea tu primer contrato para comenzar.'}
                        className="rounded-none border-0"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{contracts.data.length}</strong> de{' '}
                            <strong className="text-foreground">{contracts.total}</strong> contratos
                        </span>
                        <Pagination page={contracts} />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
