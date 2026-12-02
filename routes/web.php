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

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Los permisos de estos resources van en cada controller (HasMiddleware)
    Route::resource('companies', CompanyController::class);
    Route::patch('companies/{company}/activate', [CompanyController::class, 'activate'])
    ->name('companies.activate');
    Route::resource('managers', ManagerController::class);
    Route::patch('managers/{manager}/activate', [ManagerController::class, 'activate'])
    ->name('managers.activate');
    Route::resource('contracts', ContractController::class);
    Route::patch('contracts/{contract}/cancel',[ContractController::class, 'cancel'])->name('contracts.cancel');
    Route::resource('contracts',ContractController::class)->except(['show']);

    Route::resource('recipients', RecipientController::class);
    Route::patch('recipients/{recipient}/activate', [RecipientController::class, 'activate'])
    ->name('recipients.activate');
    Route::resource('shipments', ShipmentController::class);

    Route::resource('vehicles', VehicleController::class)->except(['show']);

    // Emergencias
    Route::middleware('can:emergency.view')->group(function () {
        Route::get('emergency', [EmergencyShipmentController::class, 'index'])->name('emergency.index');
        Route::get('emergency/{shipment}/edit', [EmergencyShipmentController::class, 'edit'])
            ->middleware('can:emergency.edit')->whereNumber('shipment')->name('emergency.edit');
        Route::patch('emergency/{shipment}', [EmergencyShipmentController::class, 'update'])
            ->middleware('can:emergency.edit')->whereNumber('shipment')->name('emergency.update');
    });

    // Envíos pendientes de asignación
    Route::get('unassigned-shipments', [PendingShipmentController::class, 'index'])
        ->middleware('can:unassignedShipments.view')
        ->name('unassigned-shipments.index');

    Route::get('unassigned-shipments/{shipment}/assign', [PendingShipmentController::class, 'assign'])
        ->middleware('can:shipments.assign')->whereNumber('shipment')
        ->name('unassigned-shipments.assign');

    Route::post('unassigned-shipments/{shipment}/assign', [PendingShipmentController::class, 'storeAssignment'])
        ->middleware('can:shipments.assign')->whereNumber('shipment')
        ->name('unassigned-shipments.assign.store');

    // Devoluciones
    Route::middleware('can:shipments.return')->group(function () {
        Route::get('returns', [ShipmentReturnController::class, 'index'])->name('returns.index');
        Route::post('returns', [ShipmentReturnController::class, 'store'])->name('returns.store');
    });

    // Reportes e historial
    Route::middleware('can:reports.view')->group(function () {
        Route::get('reports', [ShipmentReportController::class, 'index'])->name('reports.index');
        Route::get('reports/export', [ShipmentReportController::class, 'export'])
            ->middleware('can:reports.generate')->name('reports.export');
    });

    // Envíos asignados al transportista
    Route::get('assigned-shipments', [AssignedShipmentController::class, 'index'])
        ->middleware('can:assignedShipments.view')
        ->name('assigned-shipments.index');

    // Conductores
    Route::resource('transporters', TransporterController::class)
        ->only(['index', 'create', 'store', 'edit', 'update'])
        ->parameters(['transporters' => 'driver'])
        ->middleware('can:transporters.view')
        ->middlewareFor(['create', 'store'], 'can:transporters.create')
        ->middlewareFor(['edit', 'update'], 'can:transporters.edit');


    Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
