<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Driver;
use App\Models\Shipment;
use DomainException;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AssignedShipmentService
{
    public const STATUSES = ['assigned', 'in_transit', 'delivered', 'returned'];

    public function paginate(int $driverId, array $filters): LengthAwarePaginator
    {
        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? 'all';
        $digits = preg_replace('/\D/', '', $search);

        return Shipment::query()
            ->with([
                'company' => fn ($query) => $query->withTrashed(),
                'recipient',
            ])
            ->where('driver_id', $driverId)
            ->when(
                $status !== 'all',
                fn ($query) => $query->where('status', $status),
                fn ($query) => $query->whereIn('status', self::STATUSES),
            )
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search, $digits) {
                $query->whereHas('recipient', fn ($q) => $q->where('name', 'ilike', "%{$search}%"))
                    ->orWhereHas('company', fn ($q) => $q->withTrashed()->where('name', 'ilike', "%{$search}%"));

                if ($digits !== '' && strlen($digits) <= 9) {
                    $query->orWhere('id', (int) $digits);
                }
            }))
            ->latest('id')
            ->paginate(10);
    }

    /**
     * El transportista sale a entregar: el envío pasa de Asignado a En camino.
     */
    public function start(int $shipmentId, int $driverId): Shipment
    {
        return $this->startMany([$shipmentId], $driverId)->first();
    }

    public function startMany(array $shipmentIds, int $driverId): Collection
    {
        return DB::transaction(function () use ($shipmentIds, $driverId) {
            if (! Driver::query()->whereKey($driverId)->exists()) {
                throw new DomainException('No se encontró un perfil de transportista activo para tu cuenta.');
            }

            $shipments = Shipment::query()
                ->where('driver_id', $driverId)
                ->whereIn('id', $shipmentIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($shipments->count() !== count($shipmentIds)) {
                throw new DomainException('Uno o más envíos no están asignados a tu cuenta.');
            }

            if ($shipments->contains(fn (Shipment $shipment) => $shipment->status !== 'assigned')) {
                throw new DomainException('Todos los envíos seleccionados deben estar en estado Asignado.');
            }

            $loggedAt = now();

            foreach ($shipments as $shipment) {
                $shipment->update(['status' => 'in_transit']);

                AuditLog::create([
                    'shipment_id' => $shipment->id,
                    'user_id' => $driverId,
                    'logged_at' => $loggedAt,
                    'change_description' => 'El transportista marcó el envío como En camino.',
                ]);
            }

            return $shipments;
        });
    }
}
