<?php

namespace App\Services;

use App\Models\Shipment;
use DomainException;
use Illuminate\Pagination\LengthAwarePaginator;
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
        return DB::transaction(function () use ($shipmentId, $driverId) {
            $shipment = Shipment::query()
                ->where('driver_id', $driverId)
                ->lockForUpdate()
                ->findOrFail($shipmentId);

            if ($shipment->status !== 'assigned') {
                throw new DomainException('Solo puedes salir a entregar un envío que esté en estado asignado.');
            }

            $shipment->update(['status' => 'in_transit']);

            return $shipment;
        });
    }
}