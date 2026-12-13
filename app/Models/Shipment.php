<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Shipment extends Model
{
    public const STATUSES = ['registered', 'assigned', 'in_transit', 'delivered', 'returned', 'cancelled'];

    public const STATUS_LABELS = [
        'registered' => 'Pendiente',
        'assigned' => 'Asignado',
        'in_transit' => 'En camino',
        'delivered' => 'Entregado',
        'returned' => 'Devuelto',
        'cancelled' => 'Cancelado',
    ];

    public const SIZES = ['small', 'medium', 'large'];

    public const CARGO_TYPES = ['fragile', 'neutral', 'heavy'];

    protected $fillable = [
        'company_id',
        'recipient_id',
        'delivery_address',
        'manager_id',
        'driver_id',
        'size',
        'cargo_type',
        'shipment_status_id',
        'status',
    ];

    protected static function booted()
    {
        static::saving(function (Shipment $shipment) {
            if ($shipment->isDirty('shipment_status_id') && ! $shipment->isDirty('status')) {
                $status = ShipmentStatus::find($shipment->shipment_status_id);
                if ($status) {
                    $shipment->attributes['status'] = $status->code;
                }
            } elseif ($shipment->isDirty('status') && ! $shipment->isDirty('shipment_status_id')) {
                $status = ShipmentStatus::where('code', $shipment->attributes['status'])->first();
                if ($status) {
                    $shipment->attributes['shipment_status_id'] = $status->id;
                }
            }
        });
    }

    public function shipmentStatus(): BelongsTo
    {
        return $this->belongsTo(ShipmentStatus::class, 'shipment_status_id');
    }

    public function scopeWhereStatus($query, string $code)
    {
        return $query->whereHas('shipmentStatus', fn ($q) => $q->where('code', $code));
    }

    public function scopeWhereInStatus($query, array $codes)
    {
        return $query->whereHas('shipmentStatus', fn ($q) => $q->whereIn('code', $codes));
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(Recipient::class);
    }

    public function deliveryAddress(): ?string
    {
        return $this->delivery_address ?? $this->recipient?->address;
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(Manager::class);
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(Driver::class);
    }

    public function deliveryProofs(): HasMany
    {
        return $this->hasMany(DeliveryProof::class);
    }

    public function latestDeliveryProof(): HasOne
    {
        return $this->hasOne(DeliveryProof::class)->latestOfMany('proof_date');
    }

    public function latestReturn(): HasOne
    {
        return $this->hasOne(ShipmentReturn::class)->latestOfMany();
    }

    public function shipmentReturns(): HasMany
    {
        return $this->hasMany(ShipmentReturn::class);
    }

    public function latestCompletedReturn(): HasOne
    {
        return $this->shipmentReturns()->one()->ofMany(['id' => 'max'], fn ($query) => $query->where('status', 'completed'));
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class);
    }
}
