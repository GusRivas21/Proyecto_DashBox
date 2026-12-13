<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ShipmentStatus extends Model
{
    protected $fillable = [
        'code',
        'label',
    ];

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class, 'shipment_status_id');
    }
}
