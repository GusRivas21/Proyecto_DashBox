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
            new Middleware('role:transporter', only: ['deliveries', 'delivery']),
            new Middleware('can:deliveries.view', only: ['deliveries', 'delivery']),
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
                'delivered_at' => $s->auditLogs->first()?->logged_at?->toIso8601String(),
            ]);

        return Inertia::render('assigned-shipments/index', [
            'shipments' => $shipments,
            'filters'   => $filters,
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    public function deliveries(Request $request, AssignedShipmentService $service)
    {
        return Inertia::render('deliveries/index', [
            'deliveries' => $service->deliveryHistory($request->user()->id),
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    public function delivery(Request $request, int $shipment, AssignedShipmentService $service)
    {
        $record = $service->findDeliveryForDriver($shipment, $request->user()->id);
        $audit = $record->auditLogs->first();
        $transporter = $this->transporterProfile($request);

        return Inertia::render('deliveries/show', [
            'delivery' => [
                'id' => $record->id,
                'code' => 'DB-'.str_pad((string) $record->id, 4, '0', STR_PAD_LEFT),
                'delivered_at' => $audit?->logged_at?->toIso8601String(),
                'recipient' => $record->recipient?->name,
                'status' => $record->status,
                'status_label' => 'Entregado',
            ],
            'transporter' => $transporter,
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

    public function deliver(Request $request, int $shipment, AssignedShipmentService $service)
    {
        if (! $request->user()->hasRole('transporter')) {
            return back()->with('error', 'Solo un transportista puede registrar una entrega.');
        }

        if (! $request->user()->can('shipments.update_status')) {
            return back()->with('error', 'No tienes permiso para registrar entregas.');
        }

        try {
            $service->deliver($shipment, $request->user()->id);

            return back()->with('success', 'La entrega se registró correctamente.');
        } catch (ModelNotFoundException $e) {
            abort(404);
        } catch (DomainException $e) {
            return back()->with('error', $e->getMessage());
        } catch (\Exception $e) {
            report($e);

            return back()->with('error', 'No se pudo registrar la entrega. Inténtalo nuevamente.');
        }
    }

    private function transporterProfile(Request $request): array
    {
        $driver = $request->user()->driver()->with('zone')->first();

        return [
            'name' => $driver?->fullName ?? $request->user()->name,
            'zone' => $driver?->zone?->district,
        ];
    }
}
