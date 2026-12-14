import Pagination from '@/components/pagination';
import DataTable from '@/components/ui/data-table';
import RowActions from '@/components/row-actions';
import { Shipment, PermissionFlags } from '@/pages/shipments/index';
import { ShipmentFormatters } from '@/utils/shipment-formatters';

interface ShipmentTableProps {
    shipments: {
        data: Shipment[];
        total: number;
        current_page: number;
        last_page: number;
        per_page: number;
    };
    permissions: PermissionFlags;
    hasFilters: boolean;
}

export default function ShipmentTable({ shipments, permissions, hasFilters }: ShipmentTableProps) {
    const columns = [
        { key: 'recipient', header: 'Destinatario', className: 'min-w-[180px]' },
        { key: 'size', header: 'Tamaño', className: 'whitespace-nowrap', render: (s: Shipment) => ShipmentFormatters.size(s.size) },
        { key: 'cargo_type', header: 'Naturaleza', className: 'whitespace-nowrap', render: (s: Shipment) => ShipmentFormatters.cargo(s.cargo_type) },
        { key: 'created_at', header: 'Fecha', className: 'whitespace-nowrap', render: (s: Shipment) => ShipmentFormatters.date(s.created_at) },
        { 
            key: 'status', 
            header: 'Estado', 
            className: 'whitespace-nowrap',
            render: (s: Shipment) => (
                <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${ShipmentFormatters.status.className(s.status)}`}>
                    {ShipmentFormatters.status.label(s.status)}
                </span>
            )
        },
        { 
            key: 'actions', 
            header: 'Acciones', 
            className: 'w-[180px]',
            render: (s: Shipment) => {
                const showEdit = permissions.canUpdate && s.editable;
                const showDelete = permissions.canDelete && s.editable;
                const hasActions = showEdit || showDelete;

                if (!hasActions) {
                    return <span className="whitespace-nowrap text-xs text-muted-foreground">Sin acciones</span>;
                }

                return (
                    <RowActions
                        editHref={showEdit ? `/shipments/${s.id}/edit` : undefined}
                        deleteHref={showDelete ? `/shipments/${s.id}` : undefined}
                        confirmTitle="¿Cancelar envío?"
                        confirmMessage="El envío pasará a estado cancelado y ya no podrá modificarse. Solo se pueden cancelar envíos pendientes."
                        confirmButtonText="Confirmar cancelación"
                    />
                );
            }
        },
    ];

    return (
        <div className="rounded-xl border bg-card">
            <div className="flex items-center justify-between px-5 py-4">
                <h2 className="text-sm font-semibold">Envíos registrados</h2>
                <span className="text-xs text-muted-foreground">{shipments.total} registros</span>
            </div>

            <div className="overflow-x-auto">
                <DataTable
                    data={shipments.data}
                    columns={columns}
                    keyExtractor={(s) => s.id}
                    emptyMessage={hasFilters ? 'No se encontraron envíos con esos filtros.' : 'Aún no has registrado envíos.'}
                    className="rounded-none border-none"
                />
            </div>

            <Pagination page={shipments} />
        </div>
    );
}