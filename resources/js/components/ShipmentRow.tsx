import { memo } from 'react';
import RowActions from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { ShipmentFormatters } from '@/utils/shipment-formatters';
import { Shipment, PermissionFlags } from '@/pages/shipments/index';

interface ShipmentRowProps {
    shipment: Shipment;
    permissions: PermissionFlags;
}

export default memo(function ShipmentRow({ shipment, permissions }: ShipmentRowProps) {
    const canUpdate = permissions.canUpdate;
    const canDelete = permissions.canDelete;

    return (
        <tr>
            <td>{shipment.recipient ?? '—'}</td>
            <td>{ShipmentFormatters.size(shipment.size)}</td>
            <td>{ShipmentFormatters.cargo(shipment.cargo_type)}</td>
            <td>{ShipmentFormatters.date(shipment.created_at)}</td>
            <td>
                <span
                    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${ShipmentFormatters.status.className(shipment.status)}`}
                >
                    {ShipmentFormatters.status.label(shipment.status)}
                </span>
            </td>
            <td>
                <RowActions
                    editHref={
                        permissions.canUpdate && shipment.editable
                            ? `/shipments/${shipment.id}/edit`
                            : undefined
                    }
                    deleteHref={
                        permissions.canDelete && shipment.editable
                            ? `/shipments/${shipment.id}`
                            : undefined
                    }
                    confirmTitle="¿Cancelar envío?"
                    confirmMessage="El envío pasará a estado cancelado y ya no podrá modificarse. Solo se pueden cancelar envíos pendientes."
                    confirmButtonText="Confirmar cancelación"
                />
            </td>
        </tr>
    );
});