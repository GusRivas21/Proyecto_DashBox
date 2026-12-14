import Pagination from '@/components/pagination';
import DataTable from '@/components/ui/data-table';
import RowActions from '@/components/row-actions';
import { Contract, PermissionFlags } from '@/pages/contracts/index';

interface ContractTableProps {
    contracts: {
        data: Contract[];
        total: number;
        current_page: number;
        last_page: number;
        per_page: number;
    };
    permissions: PermissionFlags;
    hasFilters: boolean;
}

export default function ContractTable({ contracts, permissions, hasFilters }: ContractTableProps) {
    const columns = [
        { 
            key: 'contract_number', 
            header: 'Contrato', 
            className: 'min-w-[180px]',
            render: (c: Contract) => (
                <>
                    <div className="font-semibold text-[#1B6272] dark:text-[#A9C6D3]">{c.contract_number}</div>
                    <div className="text-xs text-muted-foreground">{c.title}</div>
                </>
            )
        },
        { 
            key: 'company', 
            header: 'Empresa', 
            className: 'min-w-[180px]',
            render: (c: Contract) => (
                <>
                    <div className="font-semibold">{c.company ?? '—'}</div>
                    <div className="text-xs text-muted-foreground">{c.tax_id ?? '—'}</div>
                </>
            )
        },
        { key: 'start_date', header: 'Inicio', className: 'whitespace-nowrap', render: (c: Contract) => c.start_date },
        { key: 'end_date', header: 'Vencimiento', className: 'whitespace-nowrap', render: (c: Contract) => c.end_date },
        { key: 'amount', header: 'Monto total', className: 'whitespace-nowrap', render: (c: Contract) => c.amount },
        { key: 'payment_frequency', header: 'Frecuencia', className: 'whitespace-nowrap', render: (c: Contract) => c.payment_frequency },
        { 
            key: 'status', 
            header: 'Estado', 
            className: 'whitespace-nowrap',
            render: (c: Contract) => {
                const displayStatus = c.is_pending ? 'pending' : c.status;
                const stateLabel: Record<string, string> = {
                    pending: 'Pendiente de inicio',
                    active: 'Vigente',
                    expired: 'Vencido',
                    cancelled: 'Cancelado',
                };
                const stateClass: Record<string, string> = {
                    pending: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400',
                    active: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',
                    expired: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
                    cancelled: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
                };
                return (
                    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${stateClass[displayStatus] ?? ''}`}>
                        {stateLabel[displayStatus] ?? displayStatus}
                    </span>
                );
            }
        },
        { 
            key: 'actions', 
            header: 'Acciones', 
            className: 'w-[180px]',
            render: (c: Contract) => {
                const displayStatus = c.is_pending ? 'pending' : c.status;
                const showEdit = permissions.canUpdate && c.can_edit;
                const showDelete = permissions.canDelete && c.can_delete;
                const showCancel = permissions.canCancel && c.can_cancel;
                const hasActions = showEdit || showDelete || showCancel;

                if (!hasActions) {
                    return <span className="whitespace-nowrap text-xs text-muted-foreground">Sin acciones</span>;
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
            }
        },
    ];

    return (
        <div className="rounded-xl border bg-card">
            <div className="flex items-center justify-between px-5 py-4">
                <h2 className="text-sm font-semibold">Contratos registrados</h2>
                <span className="text-xs text-muted-foreground">{contracts.total} registros</span>
            </div>

            <div className="overflow-x-auto">
                <DataTable
                    data={contracts.data}
                    columns={columns}
                    keyExtractor={(c) => c.id}
                    emptyMessage={hasFilters ? 'No se encontraron contratos con esos filtros.' : 'Aún no hay contratos registrados.'}
                    emptyDescription={hasFilters ? 'Intenta ajustar los filtros de búsqueda.' : undefined}
                    className="rounded-none border-none"
                />
            </div>

            <Pagination
                page={{
                    data: contracts.data,
                    total: contracts.total,
                    current_page: contracts.current_page,
                    last_page: contracts.last_page,
                    per_page: contracts.per_page,
                }}
            />
        </div>
    );
}