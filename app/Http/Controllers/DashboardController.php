<?php

namespace App\Http\Controllers;

use App\Models\Administrator;
use App\Models\Company;
use App\Models\Manager;
use App\Models\Shipment;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        if (! $user->hasRole('administrator') || ! Administrator::whereKey($user->id)->exists()) {
            return Inertia::render('dashboard');
        }

        $counts = Shipment::query()->select('status')->selectRaw('COUNT(*) AS total')
            ->groupBy('status')->pluck('total', 'status');

        return Inertia::render('dashboard/admin', [
            'overview' => [
                'shipments' => (int) $counts->sum(),
                'pending' => (int) ($counts['registered'] ?? 0),
                'inTransit' => (int) ($counts['in_transit'] ?? 0),
                'companies' => Company::count(),
                'managers' => Manager::count(),
            ],
            'statuses' => collect(Shipment::STATUS_LABELS)->map(
                fn (string $label, string $status) => ['key' => $status, 'label' => $label, 'count' => (int) ($counts[$status] ?? 0)],
            )->values(),
            'recentShipments' => Shipment::query()->with([
                'company' => fn ($query) => $query->withTrashed()->select('id', 'name'),
                'recipient:id,name',
            ])->latest('created_at')->latest('id')->limit(6)->get()->map(fn (Shipment $shipment) => [
                'id' => $shipment->id,
                'code' => 'DB-'.str_pad((string) $shipment->id, 4, '0', STR_PAD_LEFT),
                'company' => $shipment->company?->name,
                'recipient' => $shipment->recipient?->name,
                'status' => $shipment->status,
                'statusLabel' => Shipment::STATUS_LABELS[$shipment->status] ?? $shipment->status,
                'registeredOn' => $shipment->created_at?->toDateString(),
            ]),
            'canViewReports' => $user->can('reports.view'),
        ]);
    }
}
