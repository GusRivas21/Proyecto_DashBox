<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Shipment;
use App\Services\EmergencyShipmentService;
use App\Services\ShipmentService;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class EmergencyShipmentController extends Controller
{
    public function index(Request $request, EmergencyShipmentService $service): Response
    {
        $manager = $service->manager($request->user());
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(Shipment::STATUSES)],
        ]);
        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? null;

        return Inertia::render('emergency/index', [
            'shipments' => $service->paginate($manager, $search, $status),
            'filters' => ['search' => $search, 'status' => $status ?? 'all'],
            'zone' => $manager?->zone->district,
            'statuses' => Shipment::STATUS_LABELS,
            'canEdit' => $request->user()->can('emergency.edit'),
        ]);
    }

    public function edit(Request $request, EmergencyShipmentService $service, ShipmentService $shipments, int $shipment): Response
    {
        $manager = $service->manager($request->user());
        $current = $service->find($manager, $shipment);

        return Inertia::render('emergency/edit', [
            'shipment' => [
                ...$service->row($current),
                ...$current->only('recipient_id', 'size', 'cargo_type'),
                'version' => $service->version($current),
            ],
            'recipients' => $shipments->recipientsForCompany($current->company_id)->map->only(['id', 'name', 'address']),
            'allowedStatuses' => $service->statuses($current),
            'statuses' => Shipment::STATUS_LABELS,
            'audit' => $current->auditLogs()->with('user:id,name')->latest('logged_at')->latest('id')->paginate(10, ['*'], 'audit_page')
                ->through(fn (AuditLog $change) => [
                    'id' => $change->id,
                    'user' => $change->user?->name,
                    'logged_at' => $change->logged_at?->toIso8601String(),
                    'description' => $change->change_description,
                    'changes' => $change->changes,
                ]),
        ]);
    }

    public function update(Request $request, EmergencyShipmentService $service, int $shipment): RedirectResponse
    {
        $data = $request->validate([
            'recipient_id' => ['required', 'integer', 'min:1'],
            'address' => ['required', 'string', 'max:255'],
            'size' => ['sometimes', 'required', Rule::in(Shipment::SIZES)],
            'cargo_type' => ['sometimes', 'required', Rule::in(Shipment::CARGO_TYPES)],
            'status' => ['required', Rule::in(Shipment::STATUSES)],
            'version' => ['required', 'string', 'size:64'],
        ], [
            'recipient_id.*' => 'Selecciona un destinatario válido.',
            'address.required' => 'Indica la dirección de entrega.',
            'address.max' => 'La dirección admite hasta 255 caracteres.',
            'size.*' => 'Selecciona un tamaño válido para el paquete.',
            'cargo_type.*' => 'Selecciona un tipo de carga válido.',
            'status.*' => 'Selecciona un estado válido.',
            'version.*' => 'Recarga la edición para actualizar los datos del envío.',
        ]);

        try {
            $changed = $service->update($request->user(), $shipment, $data);
        } catch (QueryException $exception) {
            report($exception);

            return back()->with('error', 'No se pudo guardar la corrección y su auditoría. Inténtalo nuevamente.');
        }

        return to_route('emergency.edit', $shipment)->with('success', $changed ? 'Cambios guardados y registrados en la auditoría.' : 'El envío ya tiene estos datos.');
    }
}
