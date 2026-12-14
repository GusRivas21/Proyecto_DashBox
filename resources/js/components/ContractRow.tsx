import { memo } from 'react';
import RowActions from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { DateFormatter, MoneyFormatter, FrequencyFormatter } from '@/utils/contract-formatters';
import { Contract, DisplayState, PaymentFrequency, PermissionFlags } from '@/pages/contracts/index';

interface ContractRowProps {
    contract: Contract;
    permissions: PermissionFlags;
}

const stateLabel: Record<DisplayState, string> = {
    pending: 'Pendiente de inicio',
    active: 'Vigente',
    expired: 'Vencido',
    cancelled: 'Cancelado',
};

const stateClass: Record<DisplayState, string> = {
    pending: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400',
    active: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',
    expired: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
};

const frequencyLabel: Record<PaymentFrequency, string> = {
    single: 'Pago único',
    monthly: 'Mensual',
    quarterly: 'Trimestral',
    annual: 'Anual',
};

const money = new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' });
const date = (d: string) => d.split('-').reverse().join('/');

export default memo(function ContractRow({ contract, permissions }: ContractRowProps) {
    const displayStatus: DisplayState = contract.is_pending ? 'pending' : contract.status;

    const showEdit = permissions.canUpdate && contract.can_edit;
    const showDelete = permissions.canDelete && contract.can_delete;
    const showCancel = permissions.canCancel && contract.can_cancel;
    const hasActions = showEdit || showDelete || showCancel;

    return (
        <tr>
            {/* Código y título */}
            <td>
                <div className="font-semibold text-[#1B6272] dark:text-[#A9C6D3]">
                    {contract.contract_number}
                </div>
                <div className="text-xs text-muted-foreground">{contract.title}</div>
            </td>

            {/* Empresa */}
            <td>
                <div className="font-semibold">{contract.company ?? '—'}</div>
                <div className="text-xs text-muted-foreground">{contract.tax_id ?? '—'}</div>
            </td>

            {/* Fechas */}
            <td className="whitespace-nowrap">{DateFormatter.format(contract.start_date)}</td>
            <td className="whitespace-nowrap">{DateFormatter.format(contract.end_date)}</td>

            {/* Monto */}
            <td className="whitespace-nowrap font-medium">{MoneyFormatter.format(contract.amount)}</td>

            {/* Frecuencia */}
            <td className="whitespace-nowrap">{FrequencyFormatter.format(contract.payment_frequency)}</td>

            {/* Estado */}
            <td>
                <Badge variant="outline" className={stateClass[displayStatus]}>
                    {stateLabel[displayStatus]}
                </Badge>
            </td>

            {/* Acciones */}
            <td>
                {hasActions ? (
                    <RowActions
                        editHref={showEdit ? `/contracts/${contract.id}/edit` : undefined}
                        deleteHref={showDelete ? `/contracts/${contract.id}` : undefined}
                        cancelHref={showCancel ? `/contracts/${contract.id}/cancel` : undefined}
                        confirmTitle="¿Eliminar contrato?"
                        confirmMessage={`¿Estás seguro de que deseas eliminar el contrato ${contract.contract_number}? El registro dejará de aparecer en el listado.`}
                        confirmButtonText="Eliminar contrato"
                        cancelTitle="¿Cancelar contrato?"
                        cancelMessage={`¿Estás seguro de que deseas cancelar el contrato ${contract.contract_number}? El contrato permanecerá registrado, pero su estado cambiará a cancelado. Esta acción no podrá revertirse desde el módulo.`}
                        cancelButtonText="Cancelar contrato"
                    />
                ) : (
                    <span className="whitespace-nowrap text-xs text-muted-foreground">Sin acciones</span>
                )}
            </td>
        </tr>
    );
});