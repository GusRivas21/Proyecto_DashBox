<?php

namespace App\Models;

use App\Enums\ContractStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Contract extends Model
{
    use SoftDeletes;

    public const STATUSES = [
        'active',
        'expired',
        'cancelled',
    ];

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
        'status',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'amount' => 'decimal:2',
            'status' => ContractStatus::class,
        ];
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class)
            ->withTrashed();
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

    public function effectiveStatus(): ContractStatus
    {
        if (
            $this->status === ContractStatus::Active
            && $this->end_date->lt(today())
        ) {
            return ContractStatus::Expired;
        }

        return $this->status;
    }

    public function isPending(): bool
    {
        return $this->status === ContractStatus::Active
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
        return $this->effectiveStatus() === ContractStatus::Active;
    }
}
