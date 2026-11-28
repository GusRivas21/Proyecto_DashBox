<?php

namespace App\Services;

use App\Models\Company;
use App\Models\Manager;
use App\Models\Shipment;
use Illuminate\Pagination\LengthAwarePaginator;
use App\Models\Driver;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
class PendingShipmentService
{
    public function paginate(int $managerId, array $filters): LengthAwarePaginator
    {
        $search    = $filters['search'] ?? '';
        $companyId = $filters['company'] ?? 'all';
        $digits    = preg_replace('/\D/', '', $search);

        return Shipment::query()
            ->with([
                'company' => fn ($query) => $query->withTrashed()->with('zone'),
                'recipient',
            ])
            ->where('manager_id', $managerId)
            ->where('status', 'registered')
            ->whereNull('driver_id')
            ->when($companyId !== 'all', fn ($query) => $query->where('company_id', (int) $companyId))
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search, $digits) {
                $query->whereHas('recipient', fn ($q) => $q->where('name', 'ilike', "%{$search}%"));

            
                if ($digits !== '' && strlen($digits) <= 9) {
                    $query->orWhere('id', (int) $digits);
                }
            }))
            ->oldest()
            ->paginate(10);
    }

    /**
     * Zona del gerente y empresas de esa zona (para el filtro).
     */
    public function zoneContext(int $managerId): array
    {
        $manager = Manager::with('zone')->findOrFail($managerId);

        return [
            'zone'      => $manager->zone?->district,
            'companies' => Company::where('zone_id', $manager->zone_id)
                ->orderBy('name')
                ->get(['id', 'name']),
        ];
    }

    /**
     * Envío que el gerente puede asignar: suyo y aún pendiente.
     */
    public function findForAssignment(int $managerId, int $shipmentId): ?Shipment
    {
        return Shipment::query()
            ->with([
                'company' => fn ($query) => $query->withTrashed()->with('zone'),
                'recipient',
            ])
            ->where('manager_id', $managerId)
            ->where('status', 'registered')
            ->whereNull('driver_id')
            ->find($shipmentId);
    }

    /**
     * Transportistas disponibles de una zona.
     */
    public function availableDrivers(?int $zoneId): Collection
    {
        if ($zoneId === null) {
            return new Collection();
        }

        return Driver::query()
            ->with(['zone', 'vehicle'])
            ->where('zone_id', $zoneId)
            ->available()
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->get();
    }

    /**
     * Revalida y guarda la asignación y el estado en una sola operación.
     */
    public function assign(int $managerId, int $shipmentId, int $driverId): Shipment
    {
        return DB::transaction(function () use ($managerId, $shipmentId, $driverId) {
            $fail = fn (string $message) => throw ValidationException::withMessages(['driver_id' => $message]);

            $shipment = Shipment::query()
                ->with(['company' => fn ($query) => $query->withTrashed()])
                ->where('manager_id', $managerId)
                ->lockForUpdate()
                ->find($shipmentId);

            if (! $shipment) {
                $fail('El envío no existe o no corresponde a tu gestión.');
            }

            if ($shipment->status !== 'registered' || $shipment->driver_id !== null) {
                $fail('El envío ya no está pendiente: otra asignación lo modificó.');
            }

            $manager    = Manager::findOrFail($managerId);
            $shipmentZone = (int) $shipment->company?->zone_id;

            if ($shipmentZone === 0 || $shipmentZone !== (int) $manager->zone_id) {
                $fail('El envío ya no pertenece a tu zona.');
            }

            $driver = Driver::query()->whereKey($driverId)->lockForUpdate()->first();

            if (! $driver) {
                $fail('El transportista seleccionado ya no existe.');
            }

            if ((int) $driver->zone_id !== $shipmentZone) {
                $fail('El transportista no pertenece a la misma zona del envío.');
            }

            if (! Driver::query()->whereKey($driverId)->available()->exists()) {
                $fail('El transportista ya no está disponible.');
            }

            $shipment->update([
                'driver_id' => $driver->id,
                'status'    => 'assigned',
            ]);

            return $shipment;
        });
    }
}