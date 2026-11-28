<?php

namespace App\Http\Controllers;

use App\Services\PendingShipmentService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Inertia\Inertia;

class PendingShipmentController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('can:unassignedShipments.view', only: ['index']),
            new Middleware('can:unassignedShipments.assign', only: ['assign', 'storeAssignment']),
        ];
    }

    public function index(Request $request, PendingShipmentService $service)
    {
        $managerId = $request->user()->id;
        $company   = (string) $request->query('company', '');

        $filters = [
            'search'  => trim((string) $request->query('search', '')),
            'company' => ctype_digit($company) ? $company : 'all',
        ];

        $context = $service->zoneContext($managerId);

        $shipments = $service->paginate($managerId, $filters)
            ->withQueryString()
            ->through(fn ($s) => [
                'id'        => $s->id,
                'code'      => 'DB-' . str_pad((string) $s->id, 4, '0', STR_PAD_LEFT),
                'company'   => $s->company?->name,
                'recipient' => $s->recipient?->name,
                'district'  => $s->company?->zone?->district,
            ]);

        return Inertia::render('unassigned-shipments/index', [
            'shipments' => $shipments,
            'filters'   => $filters,
            'zone'      => $context['zone'],
            'companies' => $context['companies'],
        ]);
    }

    public function assign(Request $request, PendingShipmentService $service, int $shipment)
    {
        $s = $service->findForAssignment($request->user()->id, $shipment);

        if (! $s) {
            return redirect('/unassigned-shipments')
                ->with('error', 'Ese envío ya no está pendiente de asignación.');
        }

        return Inertia::render('unassigned-shipments/assign', [
            'shipment' => [
                'id'         => $s->id,
                'code'       => 'DB-' . str_pad((string) $s->id, 4, '0', STR_PAD_LEFT),
                'company'    => $s->company?->name,
                'recipient'  => $s->recipient?->name,
                'district'   => $s->company?->zone?->district,
                'address'    => $s->recipient?->address,
                'size'       => $s->size,
                'cargo_type' => $s->cargo_type,
            ],
            'drivers' => $service->availableDrivers($s->company?->zone_id)->map(fn ($d) => [
                'id'      => $d->id,
                'name'    => $d->full_name,
                'zone'    => $d->zone?->district,
                'vehicle' => $d->vehicle ? "{$d->vehicle->plate} · {$d->vehicle->model}" : null,
                'plate'   => $d->vehicle?->plate,
            ])->values(),
        ]);
    }

    public function storeAssignment(Request $request, PendingShipmentService $service, int $shipment)
    {
        $data = $request->validate([
            'driver_id' => ['required', 'integer'],
        ]);

        $service->assign($request->user()->id, $shipment, (int) $data['driver_id']);

        // La confirmación se muestra solo después de guardar
        return redirect('/unassigned-shipments')->with('success', 'Envío asignado correctamente.');
    }
}