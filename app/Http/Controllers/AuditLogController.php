<?php

namespace App\Http\Controllers;

use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Inertia\Inertia;

class AuditLogController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware(
                'can:audit-logs.view',
                only: ['index']
            ),
        ];
    }

    public function index(
        Request $request,
        AuditLogService $service
    ) {
        $search = $request->query('search', '');

        $filters = [
            'search' => is_string($search)
                ? trim($search)
                : '',
        ];

        $logs = $service->paginate($filters)
            ->withQueryString()
            ->through(fn ($log) => [
                'id' => $log->id,
                'shipment_id' => $log->shipment_id,
                'user' => $log->user?->name,
                'logged_at' => $log->logged_at
                    ->format('d/m/Y H:i:s'),
                'change_description' => $log->change_description,
                'changes' => $log->changes,
            ]);

        return Inertia::render('audit-logs/index', [
            'logs' => $logs,
            'filters' => $filters,
        ]);
    }
}
