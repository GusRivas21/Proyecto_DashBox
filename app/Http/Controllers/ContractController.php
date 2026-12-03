<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreContractRequest;
use App\Http\Requests\UpdateContractRequest;
use App\Models\Company;
use App\Models\Contract;
use App\Services\ContractService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Inertia\Inertia;

class ContractController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware(
                'can:contracts.view',
                only: ['index']
            ),

            new Middleware(
                'can:contracts.create',
                only: ['create', 'store']
            ),

            new Middleware(
                'can:contracts.update',
                only: ['edit', 'update']
            ),

            new Middleware(
                'can:contracts.delete',
                only: ['destroy']
            ),

            new Middleware(
                'can:contracts.cancel',
                only: ['cancel']
            ),
        ];
    }

    public function index(
        Request $request,
        ContractService $service
    ) {
        $search = $request->query('search', '');
        $status = $request->query('status');

        $filters = [
            'search' => is_string($search)
                ? trim($search)
                : '',

            'status' => in_array(
                $status,
                ['pending', 'active', 'expired', 'cancelled'],
                true
            ) ? $status : 'all',
        ];

        $contracts = $service->paginate($filters)

            ->withQueryString()

            ->through(fn ($c) => [
                'id' => $c->id,

                'contract_number' => $c->contract_number,
                'title' => $c->title,

                'company' => $c->company?->name,
                'tax_id' => $c->company?->tax_id,

                'start_date' => $c->start_date->format('Y-m-d'),
                'end_date' => $c->end_date->format('Y-m-d'),

                'amount' => $c->amount,
                'payment_frequency' => $c->payment_frequency,

                'status' => $c->effectiveStatus()->value,
                'is_pending' => $c->isPending(),

                'can_edit' => $c->canBeEdited(),
                'can_delete' => $c->canBeDeleted(),
                'can_cancel' => $c->canBeCancelled(),
            ]);

        return Inertia::render('contracts/index', [
            'contracts' => $contracts,
            'filters' => $filters,
        ]);
    }

    public function create()
    {
        return Inertia::render('contracts/create', [
            'companies' => Company::orderBy('name')
                ->get(['id', 'name', 'tax_id']),
        ]);
    }

    public function store(
        StoreContractRequest $request,
        ContractService $service
    ) {
        $service->create($request->validated());

        return redirect()
            ->route('contracts.index')
            ->with('success', 'Contrato registrado correctamente.');
    }

    public function edit(Contract $contract)
    {
        abort_unless(
            $contract->canBeEdited(),
            403,
            'Este contrato no puede ser editado.'
        );

        return Inertia::render('contracts/edit', [
            'contract' => [
                'id' => $contract->id,
                'contract_number' => $contract->contract_number,
                'company_id' => $contract->company_id,
                'title' => $contract->title,
                'description' => $contract->description,
                'amount' => $contract->amount,
                'payment_frequency' => $contract->payment_frequency,
                'start_date' => $contract->start_date->format('Y-m-d'),
                'end_date' => $contract->end_date->format('Y-m-d'),
            ],

            'companies' => Company::orderBy('name')
                ->get(['id', 'name', 'tax_id']),
        ]);
    }

    public function update(
        UpdateContractRequest $request,
        Contract $contract,
        ContractService $service
    ) {
        $service->update(
            $contract,
            $request->validated()
        );

        return redirect()
            ->route('contracts.index')
            ->with('success', 'Contrato actualizado correctamente.');
    }

    public function destroy(
        Contract $contract,
        ContractService $service
    ) {
        $service->delete($contract);

        return redirect()
            ->route('contracts.index')
            ->with('success', 'Contrato eliminado correctamente.');
    }

    public function cancel(
        Contract $contract,
        ContractService $service
    ) {
        $service->cancel($contract);

        return redirect()
            ->route('contracts.index')
            ->with('success', 'Contrato cancelado correctamente.');
    }
}
