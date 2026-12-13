<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\CompanyController;
use App\Http\Controllers\ManagerController;
use App\Http\Controllers\ContractController;
use App\Http\Controllers\RecipientController;
use App\Http\Controllers\ShipmentController;
use App\Http\Controllers\PendingShipmentController;
use App\Http\Controllers\ShipmentReportController;
use App\Http\Controllers\ShipmentReturnController;
use App\Http\Controllers\EmergencyShipmentController;
use App\Http\Controllers\TransporterController;
use App\Http\Controllers\AssignedShipmentController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\VehicleController;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth', 'throttle:120,1'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Custom routes BEFORE resources (para que matcheen primero)

    // Contracts - cancel custom route
    Route::patch('contracts/{contract}/cancel', [ContractController::class, 'cancel'])
        ->name('contracts.cancel');

    // Companies - activate custom route
    Route::patch('companies/{company}/activate', [CompanyController::class, 'activate'])
        ->name('companies.activate');

    // Managers - activate custom route
    Route::patch('managers/{manager}/activate', [ManagerController::class, 'activate'])
        ->name('managers.activate');

    // Recipients - activate custom route
    Route::patch('recipients/{recipient}/activate', [RecipientController::class, 'activate'])
        ->name('recipients.activate');

    // Resources (los permisos van en cada controller via HasMiddleware)

    Route::resource('companies', CompanyController::class);

    Route::resource('managers', ManagerController::class);

    // Contracts - NO show method en controller, por eso except(['show'])
    Route::resource('contracts', ContractController::class)->except(['show']);

    Route::resource('recipients', RecipientController::class);

    Route::resource('shipments', ShipmentController::class);

    Route::resource('vehicles', VehicleController::class)->except(['show']);

    // Transporters - resource con only y middleware específicos
    Route::resource('transporters', TransporterController::class)
        ->only(['index', 'create', 'store', 'edit', 'update'])
        ->parameters(['transporters' => 'driver'])
        ->middleware('can:transporters.view')
        ->middlewareFor(['create', 'store'], 'can:transporters.create')
        ->middlewareFor(['edit', 'update'], 'can:transporters.edit');

    // Emergencias
    Route::middleware('can:emergency.view')->group(function () {
        Route::get('emergency', [EmergencyShipmentController::class, 'index'])
            ->name('emergency.index');
        Route::get('emergency/{shipment}/edit', [EmergencyShipmentController::class, 'edit'])
            ->middleware('can:emergency.edit')
            ->whereNumber('shipment')
            ->name('emergency.edit');
        Route::patch('emergency/{shipment}', [EmergencyShipmentController::class, 'update'])
            ->middleware('can:emergency.edit')
            ->whereNumber('shipment')
            ->name('emergency.update');
    });

    // Envíos pendientes de asignación
    Route::get('unassigned-shipments', [PendingShipmentController::class, 'index'])
        ->middleware('can:unassignedShipments.view')
        ->name('unassigned-shipments.index');

    Route::get('unassigned-shipments/{shipment}/assign', [PendingShipmentController::class, 'assign'])
        ->middleware('can:shipments.assign')
        ->whereNumber('shipment')
        ->name('unassigned-shipments.assign');

    Route::post('unassigned-shipments/{shipment}/assign', [PendingShipmentController::class, 'storeAssignment'])
        ->middleware('can:shipments.assign')
        ->whereNumber('shipment')
        ->name('unassigned-shipments.assign.store');

    // Devoluciones
    Route::middleware('can:shipments.return')->group(function () {
        Route::get('returns', [ShipmentReturnController::class, 'index'])
            ->name('returns.index');
        Route::post('returns', [ShipmentReturnController::class, 'store'])
            ->name('returns.store');
    });

    // Reportes e historial
    Route::middleware('can:reports.view')->group(function () {
        Route::get('reports', [ShipmentReportController::class, 'index'])
            ->name('reports.index');
        Route::get('reports/export', [ShipmentReportController::class, 'export'])
            ->middleware('can:reports.generate')
            ->name('reports.export');
    });

    // Envíos asignados al transportista (permisos en AssignedShipmentController)
    Route::get('assigned-shipments', [AssignedShipmentController::class, 'index'])
        ->name('assigned-shipments.index');

    Route::get('assigned-shipments/{shipment}', [AssignedShipmentController::class, 'show'])
        ->whereNumber('shipment')
        ->name('assigned-shipments.show');

    // IMPORTANTE: whereNumber para que no matchee con otras rutas
    Route::patch('assigned-shipments/{shipment}', [AssignedShipmentController::class, 'update'])
        ->whereNumber('shipment')
        ->name('assigned-shipments.update');

    // Registrar entrega (En camino → Entregado, con prueba de entrega)
    Route::get('assigned-shipments/{shipment}/deliver', [AssignedShipmentController::class, 'createDelivery'])
        ->whereNumber('shipment')
        ->name('assigned-shipments.deliver.create');

    Route::post('assigned-shipments/{shipment}/deliver', [AssignedShipmentController::class, 'deliver'])
        ->whereNumber('shipment')
        ->name('assigned-shipments.deliver');

    // Historial propio del transportista
    Route::get('deliveries', [AssignedShipmentController::class, 'deliveries'])
        ->name('deliveries.index');

    Route::get('deliveries/{shipment}', [AssignedShipmentController::class, 'delivery'])
        ->whereNumber('shipment')
        ->name('deliveries.show');

    // Imagen de la prueba de entrega (disco privado, solo el transportista dueño)
    Route::get('deliveries/{shipment}/proof', [AssignedShipmentController::class, 'proof'])
        ->whereNumber('shipment')
        ->name('deliveries.proof');

    // Solicitar devolución al gerente (envío En camino)
    Route::get('assigned-shipments/{shipment}/return', [AssignedShipmentController::class, 'createReturn'])
        ->whereNumber('shipment')
        ->name('assigned-shipments.return.create');

    Route::post('assigned-shipments/{shipment}/return', [AssignedShipmentController::class, 'storeReturn'])
        ->whereNumber('shipment')
        ->name('assigned-shipments.return.store');

    // Audit logs - con middleware de permiso
    Route::get('/audit-logs', [AuditLogController::class, 'index'])
        ->middleware('can:audit-logs.view')
        ->name('audit-logs.index');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';