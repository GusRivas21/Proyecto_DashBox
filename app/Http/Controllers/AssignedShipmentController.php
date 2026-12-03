<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDeliverRequest;
use App\Http\Requests\StoreReturnRequest;
use App\Services\AssignedShipmentService;
use DomainException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class AssignedShipmentController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('can:assignedShipments.view', only: ['index']),
            new Middleware('can:assignedShipments.view', only: ['show']),
            new Middleware('can:shipments.request_return', only: ['createReturn', 'storeReturn']),
            new Middleware('role:transporter', only: ['show', 'update', 'deliveries', 'delivery', 'proof', 'createDelivery', 'deliver', 'createReturn', 'storeReturn']),
            new Middleware('can:deliveries.view', only: ['deliveries', 'delivery', 'proof']),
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
                'id'            => $s->id,
                'code'          => 'DB-' . str_pad((string) $s->id, 4, '0', STR_PAD_LEFT),
                'company'       => $s->company?->name,
                'recipient'     => $s->recipient?->name,
                'address'       => $s->recipient?->address,
                'contact'       => $s->recipient?->contact,
                'size'          => $s->size,
                'cargo_type'    => $s->cargo_type,
                'status'        => $s->status,
                'delivered_at'  => $s->latestDeliveryProof?->proof_date?->toIso8601String(),
                'return_status' => $s->latestReturn?->status,
            ]);

        return Inertia::render('assigned-shipments/index', [
            'shipments'   => $shipments,
            'filters'     => $filters,
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    public function show(Request $request, int $shipment, AssignedShipmentService $service)
    {
        $record = $service->findActiveForDriver($shipment, $request->user()->id);

        return Inertia::render('assigned-shipments/show', [
            'shipment' => [
                'id' => $record->id,
                'code' => 'DB-'.str_pad((string) $record->id, 4, '0', STR_PAD_LEFT),
                'company' => $record->company?->name,
                'recipient' => $record->recipient?->name,
                'address' => $record->deliveryAddress(),
                'contact' => $record->recipient?->contact,
                'district' => $record->company?->zone?->district,
                'status' => $record->status,
                'statusLabel' => \App\Models\Shipment::STATUS_LABELS[$record->status] ?? $record->status,
                'size' => $record->size,
                'cargoType' => $record->cargo_type,
            ],
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    public function deliveries(Request $request, AssignedShipmentService $service)
    {
        return Inertia::render('deliveries/index', [
            'deliveries'  => $service->deliveryHistory($request->user()->id),
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    public function delivery(Request $request, int $shipment, AssignedShipmentService $service)
    {
        $record = $service->findDeliveryForDriver($shipment, $request->user()->id);
        $proof = $record->latestDeliveryProof;

        return Inertia::render('deliveries/show', [
            'delivery' => [
                'id'           => $record->id,
                'code'         => 'DB-' . str_pad((string) $record->id, 4, '0', STR_PAD_LEFT),
                'delivered_at' => $proof?->proof_date?->toIso8601String(),
                'recipient'    => $record->recipient?->name,
                'received_by'  => $proof?->received_by,
                'proof_type'   => $proof?->type,
                'description'  => $proof?->description,
                'file_url'     => $proof?->file_path ? "/deliveries/{$record->id}/proof" : null,
                'status'       => $record->status,
                'status_label' => 'Entregado',
            ],
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    /**
     * Sirve la imagen de la prueba de entrega desde el disco privado.
     * findDeliveryForDriver solo devuelve entregas del propio transportista (404 si no).
     */
    public function proof(Request $request, int $shipment, AssignedShipmentService $service)
    {
        try {
            $proof = $service->findDeliveryForDriver($shipment, $request->user()->id)->latestDeliveryProof;
        } catch (ModelNotFoundException) {
            abort(404);
        }

        abort_unless($proof?->file_path && Storage::disk('local')->exists($proof->file_path), 404);

        return Storage::disk('local')->response($proof->file_path, null, [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control'          => 'private, max-age=3600',
        ]);
    }

    public function update(Request $request, int $shipment, AssignedShipmentService $service)
    {
        try {
            $service->start($shipment, $request->user()->id);

            return back()->with('success', 'El envío salió a entrega y ahora figura como En camino.');
        } catch (ModelNotFoundException) {
            abort(404);
        } catch (DomainException $e) {
            return back()->with('error', $e->getMessage());
        } catch (\Exception $e) {
            report($e);

            return back()->with('error', 'No se pudo actualizar el envío. Inténtalo nuevamente.');
        }
    }

    public function createDelivery(Request $request, int $shipment, AssignedShipmentService $service)
    {
        try {
            $record = $service->findInTransitForDriver($shipment, $request->user()->id);
        } catch (ModelNotFoundException) {
            return redirect('/assigned-shipments')
                ->with('error', 'Solo puedes registrar la entrega de un envío tuyo que esté en camino.');
        }

        return Inertia::render('assigned-shipments/deliver', [
            'shipment' => [
                'id'        => $record->id,
                'code'      => 'DB-' . str_pad((string) $record->id, 4, '0', STR_PAD_LEFT),
                'company'   => $record->company?->name,
                'recipient' => $record->recipient?->name,
                'address'   => $record->recipient?->address,
                'contact'   => $record->recipient?->contact,
            ],
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    public function deliver(StoreDeliverRequest $request, int $shipment, AssignedShipmentService $service)
    {
        try {
            $service->deliver(
                $shipment,
                $request->user()->id,
                $request->safe()->except('file'),
                $request->file('file'),
            );

            return redirect('/assigned-shipments')->with('success', 'La entrega se registró correctamente.');
        } catch (ModelNotFoundException) {
            abort(404);
        } catch (DomainException $e) {
            return redirect('/assigned-shipments')->with('error', $e->getMessage());
        } catch (\Exception $e) {
            report($e);

            return back()->with('error', 'No se pudo registrar la entrega. Inténtalo nuevamente.');
        }
    }

    public function createReturn(Request $request, int $shipment, AssignedShipmentService $service)
    {
        try {
            $record = $service->findInTransitForDriver($shipment, $request->user()->id);
        } catch (ModelNotFoundException) {
            return redirect('/assigned-shipments')
                ->with('error', 'Solo puedes solicitar la devolución de un envío tuyo que esté en camino.');
        }

        if ($service->hasOpenReturn($record)) {
            return redirect('/assigned-shipments')
                ->with('error', 'Este envío ya tiene una solicitud de devolución en curso.');
        }

        return Inertia::render('assigned-shipments/return', [
            'shipment' => [
                'id'        => $record->id,
                'code'      => 'DB-' . str_pad((string) $record->id, 4, '0', STR_PAD_LEFT),
                'company'   => $record->company?->name,
                'recipient' => $record->recipient?->name,
                'address'   => $record->recipient?->address,
                'contact'   => $record->recipient?->contact,
            ],
            'transporter' => $this->transporterProfile($request),
        ]);
    }

    public function storeReturn(StoreReturnRequest $request, int $shipment, AssignedShipmentService $service)
    {
        try {
            $service->requestReturn($shipment, $request->user()->id, $request->validated('reason'));

            return redirect('/assigned-shipments')
                ->with('success', 'Solicitud de devolución enviada. Queda pendiente de aprobación del gerente.');
        } catch (ModelNotFoundException) {
            abort(404);
        } catch (DomainException $e) {
            return redirect('/assigned-shipments')->with('error', $e->getMessage());
        } catch (\Exception $e) {
            report($e);

            return back()->with('error', 'No se pudo enviar la solicitud. Inténtalo nuevamente.');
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
