<?php

namespace App\Services;

use App\Models\Contract;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class ContractService
{
    protected AuditService $audit;

    public function __construct(AuditService $audit)
    {
        $this->audit = $audit;
    }
    public function paginate(
        array $filters,
        int $perPage = 10
    ): LengthAwarePaginator {
        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? 'all';

        return Contract::with([
            'company' => fn ($q) =>
                $q->select('id', 'name', 'tax_id')
        ])

            // Buscar por título o empresa
            ->when($search !== '', fn ($q) => $q
                ->where(fn ($w) => $w
                    ->where('title', 'ilike', "%{$search}%")
                    ->orWhereHas('company', fn ($c) => $c
                        ->where(fn ($x) => $x
                            ->where('name', 'ilike', "%{$search}%")
                            ->orWhere('legal_name', 'ilike', "%{$search}%")
                            ->orWhere('tax_id', 'ilike', "%{$search}%")
                        )
                    )
                )
            )

            // Pendientes de inicio
            ->when($status === 'pending', fn ($q) => $q
                ->whereStatus('active')
                ->whereDate('start_date', '>', today())
            )

            // Contratos vigentes
            ->when($status === 'active', fn ($q) => $q
                ->whereStatus('active')
                ->whereDate('start_date', '<=', today())
                ->whereDate('end_date', '>=', today())
            )

            // Contratos vencidos
            ->when($status === 'expired', fn ($q) => $q
                ->where(fn ($w) => $w
                    ->whereStatus('expired')
                    ->orWhere(fn ($x) => $x
                        ->whereStatus('active')
                        ->whereDate('end_date', '<', today())
                    )
                )
            )

            // Contratos cancelados
            ->when($status === 'cancelled', fn ($q) => $q
                ->whereStatus('cancelled')
            )

            ->latest('start_date')
            ->latest('id')
            ->paginate($perPage);
    }

    public function create(array $data): Contract
    {
        $this->validateOverlap($data);

        $activeStatusId = \App\Models\ContractStatus::where('code', 'active')->value('id');

        $contract = Contract::create([
            ...$data,
            'contract_status_id' => $activeStatusId,
        ]);

        $this->audit->logCreated('contrato', $contract);

        return $contract;
    }

    public function update(
        Contract $contract,
        array $data
    ): Contract {
        abort_unless(
            $contract->canBeEdited(),
            403,
            'No se puede modificar un contrato que ya inició o fue cancelado.'
        );

        $this->validateOverlap($data, $contract->id);

        $oldData = $contract->only(['title', 'description', 'start_date', 'end_date', 'amount', 'payment_frequency']);

        $contract->update($data);

        $changes = [];
        foreach ($oldData as $key => $oldValue) {
            if ($contract->$key != $oldValue) {
                $changes[$key] = ['old' => $oldValue, 'new' => $contract->$key];
            }
        }

        if (!empty($changes)) {
            $this->audit->logUpdated('contrato', $contract, $changes);
        }

        return $contract->refresh();
    }

    public function delete(Contract $contract): void
    {
        abort_unless(
            $contract->canBeDeleted(),
            403,
            'Solo se pueden eliminar contratos pendientes de inicio.'
        );

        $id = $contract->id;
        $contract->delete();

        $this->audit->logDeleted('contrato', $id);
    }

    public function cancel(Contract $contract): void
    {
        abort_unless(
            $contract->canBeCancelled(),
            403,
            'Este contrato no puede ser cancelado.'
        );

        $oldStatus = $contract->effectiveStatus();

        $cancelledStatusId = \App\Models\ContractStatus::where('code', 'cancelled')->value('id');

        $contract->update([
            'contract_status_id' => $cancelledStatusId,
        ]);

        $this->audit->logStatusChange('contrato', $contract, $oldStatus, 'cancelled');
    }

    private function validateOverlap(
        array $data,
        ?int $ignoreId = null
    ): void {
        $overlaps = Contract::query()

            ->where('company_id', $data['company_id'])

            ->whereDoesntHave('contractStatus', fn ($q) => $q->where('code', 'cancelled'))

            ->when($ignoreId !== null, fn ($q) =>
                $q->where('id', '!=', $ignoreId)
            )

            ->whereDate('start_date', '<=', $data['end_date'])

            ->whereDate('end_date', '>=', $data['start_date'])

            ->exists();

        if ($overlaps) {
            throw ValidationException::withMessages([
                'start_date' => 'Esta empresa ya tiene un contrato en ese rango de fechas.',
            ]);
        }
    }
}