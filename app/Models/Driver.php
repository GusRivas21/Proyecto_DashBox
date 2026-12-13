<?php

namespace App\Models;

use App\Models\Traits\HasSharedPrimaryKey;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Builder;

class Driver extends Model
{
    use HasSharedPrimaryKey;

    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'vehicle_id',
        'zone_id',
        'manager_id',
        'first_name',
        'last_name',
        'national_id',
        'license_number',
        'phone',
    ];

    /**
     * Disponible = tiene vehículo y no tiene envíos activos.
     */
    public function scopeAvailable(Builder $query): Builder
    {
        return $query
            ->whereNotNull('vehicle_id')
            ->whereDoesntHave('shipments', fn ($q) => $q->whereIn('status', ['assigned', 'in_transit']));
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function zone(): BelongsTo
    {
        return $this->belongsTo(Zone::class);
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(Manager::class);
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }

    public function getFullNameAttribute(): string
    {
        return trim("{$this->first_name} {$this->last_name}");
    }
}
