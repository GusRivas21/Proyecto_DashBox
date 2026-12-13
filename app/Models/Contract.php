<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Contract extends Model
{
    use SoftDeletes;

    public const STATUSES = ['active', 'expired', 'cancelled'];

    public const PAYMENT_FREQUENCIES = [
        'single',
        'monthly',
        'quarterly',
        'annual',
    ];

    protected $fillable = [
        'company_id',
        'title',
        'description',
        'start_date',
        'end_date',
        'amount',
        'payment_frequency',
        'contract_status_id',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'amount' => 'decimal:2',
        ];
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class)
            ->withTrashed();
    }

    public function contractStatus(): BelongsTo
    {
        return $this->belongsTo(ContractStatus::class, 'contract_status_id');
    }

    public function scopeWhereStatus($query, string $code)
    {
        return $query->whereHas('contractStatus', fn ($q) => $q->where('code', $code));
    }

    public function scopeWhereInStatus($query, array $codes)
    {
        return $query->whereHas('contractStatus', fn ($q) => $q->whereIn('code', $codes));
    }

    public function getContractNumberAttribute(): string
    {
        return 'CTR-' . str_pad(
            (string) $this->id,
            5,
            '0',
            STR_PAD_LEFT
        );
    }

    public function effectiveStatus(): string
    {
        if (
            $this->contractStatus?->code === 'active'
            && $this->end_date->lt(today())
        ) {
            return 'expired';
        }

        return $this->contractStatus?->code ?? 'active';
    }

    public function isPending(): bool
    {
        return $this->contractStatus?->code === 'active'
            && $this->start_date->gt(today());
    }

    public function canBeEdited(): bool
    {
        return $this->isPending();
    }

    public function canBeDeleted(): bool
    {
        return $this->isPending();
    }

    public function canBeCancelled(): bool
    {
        return $this->effectiveStatus() === 'active';
    }
}
