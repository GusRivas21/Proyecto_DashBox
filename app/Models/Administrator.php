<?php

namespace App\Models;

use App\Models\Traits\HasSharedPrimaryKey;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Administrator extends Model
{
    use HasSharedPrimaryKey;

    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'id',
        'first_name',
        'last_name',
    ];

    public function companies(): HasMany
    {
        return $this->hasMany(Company::class);
    }

    public function managers(): HasMany
    {
        return $this->hasMany(Manager::class);
    }

    public function getFullNameAttribute(): string
    {
        return trim("{$this->first_name} {$this->last_name}");
    }
}
