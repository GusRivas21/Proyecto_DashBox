<?php

namespace App\Http\Controllers;

use App\Services\AssignedShipmentService;
use DomainException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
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

    public function update(Request $request, int $shipment, AssignedShipmentService $service)
    {
        try {
            $service->start($shipment, $request->user()->id);

            return back()->with('success', 'El envío salió a entrega y ahora figura como En camino.');

        } catch (ModelNotFoundException $e) {

            abort(404);

        } catch (DomainException $e) {

            return back()->with('error', $e->getMessage());

        } catch (\Exception $e) {

            report($e);

            return back()->with('error', 'No se pudo actualizar el envío. Inténtalo nuevamente.');
        }
    }
}