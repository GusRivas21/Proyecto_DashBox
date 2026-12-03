<?php

namespace App\Http\Controllers;

use App\Models\Manager;
use App\Models\Shipment;
use App\Services\ShipmentReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ShipmentReportController extends Controller
{
    public function index(Request $request, ShipmentReportService $reports): Response
    {
        $manager = $reports->manager($request->user());
        $view = $this->view($request, $manager);
        $filters = $this->filters($request, $view);
        $filterOptions = $view === ShipmentReportService::DELIVERIES
            ? $reports->deliveryFilterOptions($manager)
            : ['companies' => [], 'drivers' => []];
        $shipments = $reports->query($manager, $view, $filters)
            ->paginate(15)->appends(['view' => $view, ...array_filter($filters, fn ($value) => $value !== '')])
            ->through(fn (Shipment $shipment) => $reports->row($shipment));

        return Inertia::render('reports/index', [
            'shipments' => $shipments,
            'view' => $view,
            'zone' => $manager?->zone->district,
            'canExport' => $request->user()->can('reports.generate'),
            'filters' => $filters,
            'companies' => $filterOptions['companies'],
            'drivers' => $filterOptions['drivers'],
        ]);
    }

    public function export(Request $request, ShipmentReportService $reports): StreamedResponse
    {
        $manager = $reports->manager($request->user());
        $view = $this->view($request, $manager);
        $filters = $this->filters($request, $view);
        $query = $reports->query($manager, $view, $filters);
        [$name, $title] = $view === ShipmentReportService::DELIVERIES
            ? ['historial-entregas.xlsx', 'Historial de entregas']
            : ['reporte-envios.xlsx', 'Reporte de envíos'];

        return response()->streamDownload(
            fn () => $reports->streamExcel($query, $title),
            $name,
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Cache-Control' => 'private, no-store'],
        );
    }

    private function view(Request $request, ?Manager $manager): string
    {
        $view = $request->query('view');
        if (in_array($view, [ShipmentReportService::DELIVERIES, ShipmentReportService::SHIPMENTS], true)) {
            return $view;
        }

        return $manager ? ShipmentReportService::DELIVERIES : ShipmentReportService::SHIPMENTS;
    }

    /** @return array{date_from: string, date_to: string, company_id: string, driver_id: string} */
    private function filters(Request $request, string $view): array
    {
        $validated = $view === ShipmentReportService::DELIVERIES
            ? $request->validate([
                'date_from' => ['nullable', 'date_format:Y-m-d'],
                'date_to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date_from'],
                'company_id' => ['nullable', 'integer', 'min:1'],
                'driver_id' => ['nullable', 'integer', 'min:1'],
            ])
            : [];

        return [
            'date_from' => (string) ($validated['date_from'] ?? ''),
            'date_to' => (string) ($validated['date_to'] ?? ''),
            'company_id' => (string) ($validated['company_id'] ?? ''),
            'driver_id' => (string) ($validated['driver_id'] ?? ''),
        ];
    }
}
