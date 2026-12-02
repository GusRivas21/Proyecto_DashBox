<?php

namespace App\Services;


use App\Models\AuditLog;
use Illuminate\Pagination\LengthAwarePaginator;

class AuditLogService
{
    public function paginate(
        array $filters,
        int $perPage = 10
    ): LengthAwarePaginator {
        $search = $filters['search'] ?? '';

        return AuditLog::with([
            'user:id,name',
        ])
            ->when($search !== '', fn ($q) => $q
                ->where(fn ($w) => $w
                    ->where(
                        'change_description',
                        'ilike',
                        "%{$search}%"
                    )
                    ->orWhereHas('user', fn ($u) => $u
                        ->where(
                            'name',
                            'ilike',
                            "%{$search}%"
                        )
                    )
                )
            )
            ->latest('logged_at')
            ->latest('id')
            ->paginate($perPage);
    }
}
