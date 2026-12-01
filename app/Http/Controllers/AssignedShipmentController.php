<?php

namespace App\Http\Controllers;

use App\Services\AssignedShipmentService;
use DomainException;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Inertia\Inertia;

class AssignedShipmentController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('can:assignedShipments.view', only: ['index']),
            new Middleware('role:transporter', only: ['update']),
            new Middleware('can:shipments.update_status', only: ['update']),
        ];
    }

    public function index(Request $request, AssignedShipmentService $service)
    {
        $filters = [
            'search' => trim((string) $request->query('search', '')),
            'status' => in_array($request->query('status'), AssignedShipmentService::STATUSES)
                ? $request->query('status')
                : 'all',
        ];

        // El id del transportista es el id del usuario con el que inicia sesión
        $shipments = $service->paginate($request->user()->id, $filters)
            ->withQueryString()
            ->through(fn ($s) => [
                'id'         => $s->id,
                'code'       => 'DB-' . str_pad((string) $s->id, 4, '0', STR_PAD_LEFT),
                'company'    => $s->company?->name,
                'recipient'  => $s->recipient?->name,
                'address'    => $s->recipient?->address,
                'contact'    => $s->recipient?->contact,
                'size'       => $s->size,
                'cargo_type' => $s->cargo_type,
                'status'     => $s->status,
            ]);

        return Inertia::render('assigned-shipments/index', [
            'shipments' => $shipments,
            'filters'   => $filters,
        ]);
    }

    public function update(Request $request, AssignedShipmentService $service)
    {
        $validated = $request->validate([
            'shipment_ids' => ['required', 'array', 'min:1'],
            'shipment_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        try {
            $shipments = $service->startMany($validated['shipment_ids'], $request->user()->id);
            $count = $shipments->count();
            $message = $count === 1
                ? 'El envío ahora figura como En camino.'
                : "{$count} envíos ahora figuran como En camino.";

            return back()->with('success', $message);
        } catch (DomainException $e) {
            return back()->with('error', $e->getMessage());
        } catch (\Exception $e) {
            report($e);

            return back()->with('error', 'No se pudieron actualizar los envíos. Inténtalo nuevamente.');
        }
    }
}
