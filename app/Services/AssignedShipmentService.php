<?php

namespace App\Services;

use App\Models\Shipment;
use App\Models\ShipmentReturn;
use DomainException;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AssignedShipmentService
{
    protected AuditService $audit;

    public function __construct(AuditService $audit)
    {
        $this->audit = $audit;
    }
    public const STATUSES = ['assigned', 'in_transit', 'delivered', 'returned'];

    public const OPEN_RETURN_STATUSES = ['pending', 'approved'];

    public function paginate(int $driverId, array $filters): LengthAwarePaginator
    {
        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? 'all';
        $digits = preg_replace('/\D/', '', $search);

        return Shipment::query()
            ->with([
                'company' => fn ($query) => $query->withTrashed(),
                'recipient',
                'latestDeliveryProof',
                'latestReturn',
                'shipmentStatus',
            ])
            ->where('driver_id', $driverId)
            ->when(
                $status !== 'all',
                fn ($query) => $query->whereStatus($status),
                fn ($query) => $query->whereInStatus(self::STATUSES),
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
        return Shipment::query()
            ->with(['recipient', 'latestDeliveryProof', 'shipmentStatus'])
            ->where('driver_id', $driverId)
            ->whereStatus('delivered')
            ->whereHas('deliveryProofs')
            ->latest('id')
            ->paginate(10)
            ->through(fn (Shipment $shipment) => [
                'id' => $shipment->id,
                'code' => 'DB-'.str_pad((string) $shipment->id, 4, '0', STR_PAD_LEFT),
                'recipient' => $shipment->recipient?->name,
                'delivered_at' => $shipment->latestDeliveryProof?->proof_date?->toIso8601String(),
                'status' => $shipment->shipmentStatus?->code ?? $shipment->status,
            ]);
    }

    public function findDeliveryForDriver(int $shipmentId, int $driverId): Shipment
    {
        return Shipment::query()
            ->with(['recipient', 'latestDeliveryProof', 'shipmentStatus'])
            ->where('driver_id', $driverId)
            ->whereStatus('delivered')
            ->whereHas('deliveryProofs')
            ->findOrFail($shipmentId);
    }

    public function findInTransitForDriver(int $shipmentId, int $driverId): Shipment
    {
        return Shipment::query()
            ->with(['company' => fn ($query) => $query->withTrashed(), 'recipient', 'shipmentStatus'])
            ->where('driver_id', $driverId)
            ->whereStatus('in_transit')
            ->findOrFail($shipmentId);
    }

    public function findActiveForDriver(int $shipmentId, int $driverId): Shipment
    {
        return Shipment::query()
            ->with([
                'company' => fn ($query) => $query->withTrashed()->with('zone'),
                'recipient',
                'shipmentStatus',
            ])
            ->where('driver_id', $driverId)
            ->whereInStatus(['assigned', 'in_transit'])
            ->findOrFail($shipmentId);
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

            $this->audit->logStatusChange('envío', $shipment, 'assigned', 'in_transit');

            return $shipment;
        });
    }

    /**
     * Registra la entrega: el envío pasa de En camino a Entregado y se guarda la prueba.
     */
    public function deliver(int $shipmentId, int $driverId, array $data, UploadedFile $file): Carbon
    {
        $path = null;

        try {
            return DB::transaction(function () use ($shipmentId, $driverId, $data, $file, &$path) {
                $shipment = Shipment::query()
                    ->lockForUpdate()
                    ->findOrFail($shipmentId);

                if ($shipment->driver_id !== $driverId) {
                    throw new DomainException('Este envío no está asignado a tu cuenta.');
                }

                if ($shipment->status !== 'in_transit') {
                    throw new DomainException('Solo puedes registrar la entrega de un envío que esté en camino.');
                }

                if ($this->hasOpenReturn($shipment)) {
                    throw new DomainException('Este envío tiene una devolución en curso y no se puede marcar como entregado.');
                }

                $deliveredAt = now();
                $path = $file->store("delivery-proofs/{$shipment->id}", 'local');
                if ($path) {
                    Storage::disk('local')->delete($path);
                }

                $shipment->update(['status' => 'delivered']);

                $shipment->deliveryProofs()->create([
                    'user_id' => $driverId,
                    'proof_date' => $deliveredAt,
                    'type' => $data['type'],
                    'received_by' => $data['received_by'],
                    'description' => $data['description'] ?? null,
                    'file_path' => $path,
                ]);

                $this->audit->logStatusChange('envío', $shipment, 'in_transit', 'delivered');

                return $deliveredAt;
            });
        } catch (\Throwable $e) {
            if ($path) {
                Storage::disk('public')->delete($path);
            }

            throw $e;
        }
    }

    public function hasOpenReturn(Shipment $shipment): bool
    {
        return $shipment->shipmentReturns()
            ->whereIn('status', self::OPEN_RETURN_STATUSES)
            ->exists();
    }

    /**
     * El transportista solicita la devolución de un envío en camino.
     * Queda pendiente hasta que el gerente la apruebe o la rechace.
     */
    public function requestReturn(int $shipmentId, int $driverId, string $reason): ShipmentReturn
    {
        return DB::transaction(function () use ($shipmentId, $driverId, $reason) {
            $shipment = Shipment::query()
                ->where('driver_id', $driverId)
                ->lockForUpdate()
                ->findOrFail($shipmentId);

            if ($shipment->status !== 'in_transit') {
                throw new DomainException('Solo puedes solicitar la devolución de un envío que esté en camino.');
            }

            if ($this->hasOpenReturn($shipment)) {
                throw new DomainException('Este envío ya tiene una solicitud de devolución en curso.');
            }

            $return = $shipment->shipmentReturns()->create([
                'return_date' => now()->toDateString(),
                'reason' => $reason,
                'status' => 'pending',
            ]);

            $this->audit->log(
                "Solicitud de devolución para envío #{$shipment->id}: {$reason}",
                $shipment,
                ['event' => 'return_requested', 'return_id' => $return->id, 'reason' => $reason]
            );

            return $return;
        });
    }
}
