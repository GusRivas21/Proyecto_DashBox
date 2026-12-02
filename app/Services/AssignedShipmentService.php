<?php

namespace App\Services;

use App\Models\Shipment;
use DomainException;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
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
                'auditLogs' => fn ($query) => $query
                    ->where('user_id', $driverId)
                    ->where('change_description', 'Entrega registrada por el transportista')
                    ->latest('logged_at'),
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

    public function deliveryHistory(int $driverId): LengthAwarePaginator
    {
        $deliveryAudit = fn ($query) => $query
            ->where('user_id', $driverId)
            ->where('change_description', 'Entrega registrada por el transportista');

        return Shipment::query()
            ->with([
                'recipient',
                'auditLogs' => fn ($query) => $deliveryAudit($query)->latest('logged_at'),
            ])
            ->where('driver_id', $driverId)
            ->where('status', 'delivered')
            ->whereHas('auditLogs', $deliveryAudit)
            ->latest('id')
            ->paginate(10)
            ->through(fn (Shipment $shipment) => [
                'id' => $shipment->id,
                'code' => 'DB-'.str_pad((string) $shipment->id, 4, '0', STR_PAD_LEFT),
                'recipient' => $shipment->recipient?->name,
                'delivered_at' => $shipment->auditLogs->first()?->logged_at?->toIso8601String(),
                'status' => $shipment->status,
            ]);
    }

    public function findDeliveryForDriver(int $shipmentId, int $driverId): Shipment
    {
        $deliveryAudit = fn ($query) => $query
            ->where('user_id', $driverId)
            ->where('change_description', 'Entrega registrada por el transportista');

        return Shipment::query()
            ->with([
                'recipient',
                'auditLogs' => fn ($query) => $deliveryAudit($query)->latest('logged_at'),
            ])
            ->where('driver_id', $driverId)
            ->where('status', 'delivered')
            ->whereHas('auditLogs', $deliveryAudit)
            ->findOrFail($shipmentId);
    }

    public function deliver(int $shipmentId, int $driverId): Carbon
    {
        return DB::transaction(function () use ($shipmentId, $driverId) {
            $shipment = Shipment::query()
                ->lockForUpdate()
                ->findOrFail($shipmentId);

            if ($shipment->driver_id !== $driverId) {
                throw new DomainException('Este envío no está asignado a tu cuenta.');
            }

            if (! in_array($shipment->status, ['assigned', 'in_transit'], true)) {
                throw new DomainException('Solo puedes registrar la entrega de un envío asignado o en camino.');
            }

            $deliveredAt = now();
            if (! $shipment->update(['status' => 'delivered'])) {
                throw new \RuntimeException('No se pudo actualizar el estado del envío.');
            }

            $shipment->auditLogs()->create([
                'user_id' => $driverId,
                'logged_at' => $deliveredAt,
                'change_description' => 'Entrega registrada por el transportista',
            ]);

            return $deliveredAt;
        });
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
