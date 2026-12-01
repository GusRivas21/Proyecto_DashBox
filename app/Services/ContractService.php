<?php

namespace App\Services;

use App\Enums\ContractStatus;
use App\Models\Contract;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class ContractService
{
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
                ->where('status', ContractStatus::Active->value)
                ->whereDate('start_date', '>', today())
            )

            // Contratos vigentes
            ->when($status === 'active', fn ($q) => $q
                ->where('status', ContractStatus::Active->value)
                ->whereDate('start_date', '<=', today())
                ->whereDate('end_date', '>=', today())
            )

            // Contratos vencidos
            ->when($status === 'expired', fn ($q) => $q
                ->where(fn ($w) => $w
                    ->where('status', ContractStatus::Expired->value)
                    ->orWhere(fn ($x) => $x
                        ->where('status', ContractStatus::Active->value)
                        ->whereDate('end_date', '<', today())
                    )
                )
            )

            // Contratos cancelados
            ->when($status === 'cancelled', fn ($q) => $q
                ->where('status', ContractStatus::Cancelled->value)
            )

            ->latest('start_date')
            ->latest('id')
            ->paginate($perPage);
    }

    public function create(array $data): Contract
    {
        $this->validateOverlap($data);

        return Contract::create([
            ...$data,
            'status' => ContractStatus::Active,
        ]);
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

        $contract->update($data);

        return $contract->refresh();
    }

    public function delete(Contract $contract): void
    {
        abort_unless(
            $contract->canBeDeleted(),
            403,
            'Solo se pueden eliminar contratos pendientes de inicio.'
        );

        $contract->delete();
    }

    public function cancel(Contract $contract): void
    {
        abort_unless(
            $contract->canBeCancelled(),
            403,
            'Este contrato no puede ser cancelado.'
        );

        $contract->update([
            'status' => ContractStatus::Cancelled,
        ]);
    }

    private function validateOverlap(
        array $data,
        ?int $ignoreId = null
    ): void {
        $overlaps = Contract::query()

            ->where('company_id', $data['company_id'])

            ->where(
                'status',
                '!=',
                ContractStatus::Cancelled->value
            )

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