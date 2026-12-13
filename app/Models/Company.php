<?php

namespace App\Models;

use App\Models\Traits\HasSharedPrimaryKey;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Company extends Model
{
    use HasSharedPrimaryKey;

    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'zone_id',
        'administrator_id',
        'legal_name',
        'name',
        'tax_id',
        'phone',
    ];

    public function zone(): BelongsTo
    {
        return $this->belongsTo(Zone::class);
    }

    public function administrator(): BelongsTo
    {
        return $this->belongsTo(Administrator::class);
    }

    public function recipients(): HasMany
    {
        return $this->hasMany(Recipient::class);
    }

    public function contracts(): HasMany
    {
        return $this->hasMany(Contract::class);
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }

    public function getFullNameAttribute(): string
    {
        return $this->name ?? $this->legal_name ?? '';
    }
}
