<?php

namespace App\Http\Controllers;

use App\Models\Administrator;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Manager;
use App\Models\Shipment;
use App\Models\Vehicle;
use App\Models\Zone;
use App\Services\ShipmentService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, ShipmentService $shipmentService): Response
    {
        $user = $request->user();

        if ($user->hasRole('administrator')) {
            $administrator = Administrator::query()->find($user->id);
            abort_unless($administrator, 403, 'Tu cuenta necesita un perfil de administrador activo.');

            return $this->administrator($request, $administrator);
        }

        if ($user->hasRole('manager')) {
            $manager = Manager::query()->with('zone')->find($user->id);
            abort_unless($manager?->zone, 403, 'Tu cuenta necesita un perfil de gerente activo con una zona asignada.');

            return $this->manager($request, $manager);
        }

        if ($user->hasRole('company')) {
            $company = Company::query()->with('zone')->find($user->id);
            abort_unless($company, 403, 'Tu cuenta necesita un perfil de empresa activo.');

            return $this->company($request, $company, $shipmentService);
        }

        if ($user->hasRole('transporter')) {
            $driver = Driver::query()->with(['zone', 'vehicle'])->find($user->id);
            abort_unless($driver, 403, 'Tu cuenta necesita un perfil de transportista activo.');

            return $this->transporter($request, $driver);
        }

        return Inertia::render('dashboard');
    }

    private function administrator(Request $request, Administrator $administrator): Response
    {
        $counts = Shipment::query()->select('status')->selectRaw('COUNT(*) AS total')
            ->groupBy('status')->pluck('total', 'status');

        $deliveries = Shipment::query()->with([
            'company' => fn ($query) => $query->withTrashed()->select('id', 'name'),
            'recipient:id,name',
            'latestDeliveryProof',
        ])->where('status', 'delivered')->latest('id')->limit(6)->get()->map(fn (Shipment $shipment) => [
            'id' => $shipment->id,
            'code' => $this->shipmentCode($shipment->id),
            'company' => $shipment->company?->name,
            'recipient' => $shipment->recipient?->name,
            'deliveredAt' => $shipment->latestDeliveryProof?->proof_date?->toIso8601String(),
        ]);

        return Inertia::render('dashboard/admin', [
            'profile' => [
                'name' => trim($administrator->first_name.' '.$administrator->last_name) ?: $request->user()->name,
                'role' => 'Administrador general',
                'location' => 'Acceso global',
            ],
            'overview' => [
                'companies' => Company::withTrashed()->count(),
                'managers' => Manager::withTrashed()->count(),
                'deliveries' => (int) ($counts['delivered'] ?? 0),
                'zonesWithManager' => Zone::query()->whereHas('managers')->count(),
                'shipments' => (int) $counts->sum(),
            ],
            'statuses' => collect([
                'registered' => 'Pendiente',
                'assigned' => 'Asignado',
                'in_transit' => 'En camino',
                'delivered' => 'Entregado',
                'returned' => 'Devuelto',
            ])->map(fn (string $label, string $status) => [
                'key' => $status,
                'label' => $label,
                'count' => (int) ($counts[$status] ?? 0),
            ])->values(),
            'deliveries' => $deliveries,
            'access' => [
                'companies' => $request->user()->can('companies.create') ? '/companies/create' : null,
                'managers' => $request->user()->can('managers.create') ? '/managers/create' : null,
                'emergency' => $request->user()->can('emergency.view') ? '/emergency' : null,
                'audit' => $request->user()->can('audit-logs.view') ? '/audit-logs' : null,
                'reports' => $request->user()->can('reports.view') ? '/reports?view=deliveries' : null,
            ],
        ]);
    }

    private function company(Request $request, Company $company, ShipmentService $shipmentService): Response
    {
        $shipments = Shipment::query()->with(['recipient:id,name', 'company.zone:id,district'])
            ->where('company_id', $company->id)->latest('created_at')->latest('id')->limit(6)->get();

        return Inertia::render('dashboard/company', [
            'profile' => [
                'name' => $company->name,
                'role' => 'Empresa cliente',
                'location' => $company->zone?->district,
            ],
            'overview' => [
                'recipients' => $company->recipients()->count(),
                'shipments' => $company->shipments()->count(),
                'pending' => $company->shipments()->where('status', 'registered')->count(),
                'delivered' => $company->shipments()->where('status', 'delivered')->count(),
            ],
            'recentShipments' => $shipments->map(fn (Shipment $shipment) => [
                'id' => $shipment->id,
                'code' => $this->shipmentCode($shipment->id),
                'recipient' => $shipment->recipient?->name,
                'district' => $shipment->company?->zone?->district,
                'status' => $shipment->status,
                'statusLabel' => Shipment::STATUS_LABELS[$shipment->status] ?? $shipment->status,
            ]),
            'contractActive' => $shipmentService->hasActiveContract($company->id),
            'access' => [
                'createShipment' => $request->user()->can('shipments.create') ? '/shipments/create' : null,
                'createRecipient' => $request->user()->can('recipients.create') ? '/recipients/create' : null,
                'recipients' => $request->user()->can('recipients.view') ? '/recipients' : null,
                'shipments' => $request->user()->can('shipments.view') ? '/shipments' : null,
            ],
        ]);
    }

    private function manager(Request $request, Manager $manager): Response
    {
        $pending = Shipment::query()->with([
            'company' => fn ($query) => $query->withTrashed()->with('zone'),
            'recipient:id,name',
        ])->where('status', 'registered')->whereNull('driver_id')
            ->whereHas('company', fn ($query) => $query->withTrashed()->where('zone_id', $manager->zone_id))
            ->oldest()->limit(6)->get();

        return Inertia::render('dashboard/manager', [
            'profile' => [
                'name' => trim($manager->first_name.' '.$manager->last_name),
                'role' => 'Gerente de zona',
                'location' => $manager->zone->district,
            ],
            'zone' => $manager->zone->district,
            'overview' => [
                'pending' => Shipment::query()->where('status', 'registered')->whereNull('driver_id')
                    ->whereHas('company', fn ($query) => $query->withTrashed()->where('zone_id', $manager->zone_id))->count(),
                'vehicles' => Vehicle::query()->where('manager_id', $manager->id)->count(),
                'transporters' => Driver::query()->where('zone_id', $manager->zone_id)->count(),
                'delivered' => Shipment::query()->where('status', 'delivered')
                    ->whereHas('company', fn ($query) => $query->withTrashed()->where('zone_id', $manager->zone_id))->count(),
            ],
            'pendingShipments' => $pending->map(fn (Shipment $shipment) => [
                'id' => $shipment->id,
                'code' => $this->shipmentCode($shipment->id),
                'company' => $shipment->company?->name,
                'recipient' => $shipment->recipient?->name,
                'status' => 'registered',
            ]),
            'access' => [
                'assign' => $request->user()->can('shipments.assign') ? '/unassigned-shipments' : null,
                'vehicles' => $request->user()->can('vehicles.create') ? '/vehicles/create' : null,
                'transporters' => $request->user()->can('transporters.create') ? '/transporters/create' : null,
                'returns' => $request->user()->can('shipments.return') ? '/returns' : null,
                'reports' => $request->user()->can('reports.view') ? '/reports?view=deliveries' : null,
            ],
        ]);
    }

    private function transporter(Request $request, Driver $driver): Response
    {
        $base = Shipment::query()->where('driver_id', $driver->id);
        $activeShipments = Shipment::query()->with(['recipient:id,name', 'company' => fn ($query) => $query->withTrashed()->with('zone')])
            ->where('driver_id', $driver->id)->whereIn('status', ['assigned', 'in_transit'])
            ->latest('id')->limit(6)->get();

        return Inertia::render('dashboard/transporter', [
            'profile' => [
                'name' => $driver->fullName ?: $request->user()->name,
                'role' => 'Transportista',
                'location' => $driver->zone?->district,
            ],
            'overview' => [
                'assigned' => (clone $base)->where('status', 'assigned')->count(),
                'inTransit' => (clone $base)->where('status', 'in_transit')->count(),
                'delivered' => (clone $base)->where('status', 'delivered')->count(),
                'vehicle' => $driver->vehicle ? 1 : 0,
            ],
            'vehicle' => $driver->vehicle ? [
                'plate' => $driver->vehicle->plate,
                'description' => trim($driver->vehicle->brand.' '.$driver->vehicle->model),
            ] : null,
            'activeShipments' => $activeShipments->map(fn (Shipment $shipment) => [
                'id' => $shipment->id,
                'code' => $this->shipmentCode($shipment->id),
                'recipient' => $shipment->recipient?->name,
                'district' => $shipment->company?->zone?->district,
                'status' => $shipment->status,
                'statusLabel' => Shipment::STATUS_LABELS[$shipment->status] ?? $shipment->status,
            ]),
            'access' => [
                'shipments' => $request->user()->can('assignedShipments.view') ? '/assigned-shipments' : null,
                'deliveries' => $request->user()->can('deliveries.view') ? '/deliveries' : null,
            ],
        ]);
    }

    private function shipmentCode(int $id): string
    {
        return 'DB-'.str_pad((string) $id, 4, '0', STR_PAD_LEFT);
    }
}
