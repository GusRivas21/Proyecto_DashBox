<?php

namespace App\Services;

use App\Models\Company;
use App\Models\Driver;
use App\Models\Manager;
use App\Models\Shipment;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PendingShipmentService
{
    protected AuditService $audit;

    public function __construct(AuditService $audit)
    {
        $this->audit = $audit;
    }
    public function paginate(int $managerId, array $filters): LengthAwarePaginator
    {
        $search = $filters['search'] ?? '';
        $companyId = $filters['company'] ?? 'all';
        $digits = preg_replace('/\D/', '', $search);

        return $this->pendingInZone($this->zoneId($managerId))
            ->with([
                'company' => fn ($query) => $query->withTrashed()->with('zone'),
                'recipient',
            ])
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
            'zone' => $manager->zone?->district,
            'companies' => Company::where('zone_id', $manager->zone_id)
                ->orderBy('name')
                ->get(['id', 'name']),
        ];
    }

    /**
     * Envío que el gerente puede asignar: de su zona y aún pendiente.
     */
    public function findForAssignment(int $managerId, int $shipmentId): ?Shipment
    {
        return $this->pendingInZone($this->zoneId($managerId))
            ->with([
                'company' => fn ($query) => $query->withTrashed()->with('zone'),
                'recipient',
            ])
            ->find($shipmentId);
    }

    /**
     * Transportistas disponibles de una zona.
     */
    public function availableDrivers(?int $zoneId): Collection
    {
        if ($zoneId === null) {
            return new Collection;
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
        $zoneId = $this->zoneId($managerId);

        return DB::transaction(function () use ($zoneId, $shipmentId, $driverId) {
            // La consulta ya exige: de mi zona + estado registrado + sin conductor.
            $shipment = $this->pendingInZone($zoneId)->lockForUpdate()->find($shipmentId);

            throw_unless($shipment, $this->invalid('El envío ya no está pendiente en tu zona.'));

            $driver = Driver::query()
                ->where('zone_id', $zoneId)
                ->lockForUpdate()
                ->find($driverId);

            throw_unless($driver, $this->invalid('El transportista no existe o no pertenece a la zona del envío.'));

            throw_unless(
                Driver::query()->whereKey($driverId)->available()->exists(),
                $this->invalid('El transportista ya no está disponible.'),
            );

            $shipment->update([
                'driver_id' => $driver->id,
                'status' => 'assigned',
            ]);

            $this->audit->logStatusChange('envío', $shipment, 'registered', 'assigned');

            return $shipment;
        });
    }

    /**
     * Envíos pendientes de asignación en una zona (según la zona de la empresa).
     */
    private function pendingInZone(int $zoneId): Builder
    {
        return Shipment::query()
            ->with('shipmentStatus')
            ->whereHas('company', fn ($q) => $q->withTrashed()->where('zone_id', $zoneId))
            ->whereStatus('registered')
            ->whereNull('driver_id');
    }

    /**
     * Zona del gerente; falla con 403 si no tiene perfil activo o zona asignada.
     */
    private function zoneId(int $managerId): int
    {
        $zoneId = Manager::whereKey($managerId)->value('zone_id');

        abort_if($zoneId === null, 403, 'Tu cuenta necesita un perfil de gerente activo con una zona asignada.');

        return (int) $zoneId;
    }

    private function invalid(string $message): ValidationException
    {
        return ValidationException::withMessages(['driver_id' => $message]);
    }
}
