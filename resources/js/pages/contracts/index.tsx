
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

type State = 'active' | 'expired' | 'cancelled';

type DisplayState = State | 'pending';

type StatusFilter = 'all' | DisplayState;

type PaymentFrequency =
    | 'single'
    | 'monthly'
    | 'quarterly'
    | 'annual';

type Contract = {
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

type PageProps = {
    contracts: Paginated<Contract> & {
        total: number;
    };

    filters: {
        search: string;
        status: StatusFilter;
    };

    flash?: {
        success?: string | null;
    };

    auth: {
        user: {
            permissions: string[];
        } | null;
    };
};

const stateLabel: Record<DisplayState, string> = {
    pending: 'Pendiente de inicio',
    active: 'Vigente',
    expired: 'Vencido',
    cancelled: 'Cancelado',
};

const stateClass: Record<DisplayState, string> = {
    pending:
        'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400',

    active:
        'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',

    expired:
        'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',

    cancelled:
        'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
};

const frequencyLabel: Record<PaymentFrequency, string> = {
    single: 'Pago único',
    monthly: 'Mensual',
    quarterly: 'Trimestral',
    annual: 'Anual',
};

const money = new Intl.NumberFormat('es-SV', {
    style: 'currency',
    currency: 'USD',
});

const date = (d: string) =>
    d.split('-').reverse().join('/');

export default function ContractsIndex() {
    const { contracts, filters, flash, auth } =
        usePage<PageProps>().props;

    // Permisos del usuario
    const permissions = auth.user?.permissions ?? [];

    const canCreate = permissions.includes('contracts.create');
    const canUpdate = permissions.includes('contracts.update');
    const canDelete = permissions.includes('contracts.delete');
    const canCancel = permissions.includes('contracts.cancel');

    // Filtros del listado
    const {
        search,
        setSearch,
        status,
        setStatus,
        hasFilters,
    } = useListFilters<StatusFilter>('/contracts', filters);

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Contratos',
                    href: '/contracts',
                },
            ]}
        >
            <Head title="Contratos" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">

                {/* Encabezado */}
                <PageHeader
                    title="Contratos"
                    description="Administra los contratos comerciales, sus condiciones económicas y períodos de vigencia."
                >
                    {canCreate && (
                        <Link
                            href="/contracts/create"
                            className="btn-brand"
                        >
                            Registrar contrato
                        </Link>
                    )}
                </PageHeader>

                {/* Mensajes de confirmación */}
                <FlashMessage message={flash?.success} />

                {/* Filtros */}
                <div className="flex flex-wrap gap-4">

                    {/* Búsqueda */}
                    <div className="grid w-72 gap-1.5">
                        <Label
                            htmlFor="search"
                            className="text-xs"
                        >
                            Buscar contrato
                        </Label>

                        <Input
                            id="search"
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            placeholder="Título, empresa o NIT"
                        />
                    </div>

                    {/* Estado */}
                    <div className="grid w-52 gap-1.5">
                        <Label
                            htmlFor="status"
                            className="text-xs"
                        >
                            Estado
                        </Label>

                        <select
                            id="status"
                            value={status}
                            onChange={(e) =>
                                setStatus(
                                    e.target.value as StatusFilter
                                )
                            }
                            className="filter-select"
                        >
                            <option value="all">
                                Todos
                            </option>

                            <option value="pending">
                                Pendientes de inicio
                            </option>

                            <option value="active">
                                Vigentes
                            </option>

                            <option value="expired">
                                Vencidos
                            </option>

                            <option value="cancelled">
                                Cancelados
                            </option>
                        </select>
                    </div>
                </div>

                {/* Tabla de contratos */}
                <div className="rounded-xl border bg-card">

                    {/* Encabezado de tabla */}
                    <div className="flex items-center justify-between px-5 py-4">
                        <h2 className="text-sm font-semibold">
                            Contratos registrados
                        </h2>

                        <span className="text-xs text-muted-foreground">
                            {contracts.total} registros
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="data-table">

                            <thead>
                                <tr>
                                    <th>Contrato</th>
                                    <th>Empresa</th>
                                    <th>Inicio</th>
                                    <th>Vencimiento</th>
                                    <th>Monto total</th>
                                    <th>Frecuencia</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>

                                {/* Tabla vacía */}
                                {contracts.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="empty"
                                        >
                                            {hasFilters
                                                ? 'No se encontraron contratos con esos filtros.'
                                                : 'Aún no hay contratos registrados.'}
                                        </td>
                                    </tr>
                                )}

                                {/* Registros */}
                                {contracts.data.map((c) => {
                                    // Estado visual del contrato
                                    const displayStatus: DisplayState =
                                        c.is_pending
                                            ? 'pending'
                                            : c.status;

                                    // Acciones según permisos y reglas de negocio
                                    const showEdit =
                                        canUpdate && c.can_edit;

                                    const showDelete =
                                        canDelete && c.can_delete;

                                    const showCancel =
                                        canCancel && c.can_cancel;

                                    const hasActions =
                                        showEdit ||
                                        showDelete ||
                                        showCancel;

                                    return (
                                        <tr key={c.id}>

                                            {/* Código y título */}
                                            <td>
                                                <div className="font-semibold text-[#146477] dark:text-[#A9C6D3]">
                                                    {c.contract_number}
                                                </div>

                                                <div className="text-xs text-muted-foreground">
                                                    {c.title}
                                                </div>
                                            </td>

                                            {/* Empresa */}
                                            <td>
                                                <div className="font-semibold">
                                                    {c.company ?? '—'}
                                                </div>

                                                <div className="text-xs text-muted-foreground">
                                                    {c.tax_id ?? '—'}
                                                </div>
                                            </td>

                                            {/* Fecha de inicio */}
                                            <td className="whitespace-nowrap">
                                                {date(c.start_date)}
                                            </td>

                                            {/* Fecha de vencimiento */}
                                            <td className="whitespace-nowrap">
                                                {date(c.end_date)}
                                            </td>

                                            {/* Monto total */}
                                            <td className="whitespace-nowrap font-medium">
                                                {money.format(Number(c.amount))}
                                            </td>

                                            {/* Frecuencia de pago */}
                                            <td className="whitespace-nowrap">
                                                {frequencyLabel[c.payment_frequency]}
                                            </td>

                                            {/* Estado */}
                                            <td>
                                                <span
                                                    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${stateClass[displayStatus]}`}
                                                >
                                                    {stateLabel[displayStatus]}
                                                </span>
                                            </td>

                                            {/* Acciones */}
                                            <td>
                                                {hasActions ? (
                                                    <RowActions
                                                        editHref={
                                                            showEdit
                                                                ? `/contracts/${c.id}/edit`
                                                                : undefined
                                                        }

                                                        deleteHref={
                                                            showDelete
                                                                ? `/contracts/${c.id}`
                                                                : undefined
                                                        }

                                                        cancelHref={
                                                            showCancel
                                                                ? `/contracts/${c.id}/cancel`
                                                                : undefined
                                                        }

                                                        confirmTitle="¿Eliminar contrato?"

                                                        confirmMessage={`¿Estás seguro de que deseas eliminar el contrato ${c.contract_number}? El registro dejará de aparecer en el listado.`}

                                                        confirmButtonText="Eliminar contrato"

                                                        cancelTitle="¿Cancelar contrato?"

                                                        cancelMessage={`¿Estás seguro de que deseas cancelar el contrato ${c.contract_number}? El contrato permanecerá registrado, pero su estado cambiará a cancelado. Esta acción no podrá revertirse desde el módulo.`}

                                                        cancelButtonText="Cancelar contrato"
                                                    />
                                                ) : (
                                                    <span className="whitespace-nowrap text-xs text-muted-foreground">
                                                        Sin acciones
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginación */}
                    <Pagination page={contracts} />
                </div>
            </div>
        </AppLayout>
    );
}
