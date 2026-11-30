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
use Spatie\Permission\Middleware\RoleMiddleware;
use App\Http\Controllers\AssignedShipmentController;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    Route::resource('companies', CompanyController::class);
    Route::resource('managers', ManagerController::class);
    Route::resource('contracts', ContractController::class);
    Route::resource('recipients', RecipientController::class);
    Route::resource('shipments', ShipmentController::class);

    Route::middleware([RoleMiddleware::class.':administrator|manager', 'can:emergency.view'])->group(function () {
        Route::get('emergency', [EmergencyShipmentController::class, 'index'])->name('emergency.index');
        Route::get('emergency/{shipment}/edit', [EmergencyShipmentController::class, 'edit'])
            ->middleware('can:emergency.edit')->whereNumber('shipment')->name('emergency.edit');
        Route::patch('emergency/{shipment}', [EmergencyShipmentController::class, 'update'])
            ->middleware('can:emergency.edit')->whereNumber('shipment')->name('emergency.update');
    });

    // Envíos pendientes de asignación
    Route::get('unassigned-shipments', [PendingShipmentController::class, 'index'])
        ->name('unassigned-shipments.index');

    Route::get('unassigned-shipments/{shipment}/assign', [PendingShipmentController::class, 'assign'])
        ->name('unassigned-shipments.assign');

    Route::post('unassigned-shipments/{shipment}/assign', [PendingShipmentController::class, 'storeAssignment'])
        ->name('unassigned-shipments.assign.store');

    // Devoluciones
    Route::middleware('can:shipments.return')->group(function () {
        Route::get('returns', [ShipmentReturnController::class, 'index'])->name('returns.index');
        Route::post('returns', [ShipmentReturnController::class, 'store'])->name('returns.store');
    });

    // Reportes e historial
    Route::middleware([RoleMiddleware::class.':administrator|manager', 'can:reports.view'])->group(function () {
        Route::get('reports', [ShipmentReportController::class, 'index'])->name('reports.index');
        Route::get('reports/export', [ShipmentReportController::class, 'export'])
            ->middleware('can:reports.generate')->name('reports.export');
    });
    Route::get('shipments', [ShipmentController::class, 'index'])
        ->middleware('can:shipments.view')
        ->name('shipments.index');

    // Envíos asignados al transportista
    Route::get('assigned-shipments', [AssignedShipmentController::class, 'index'])
        ->name('assigned-shipments.index');

    Route::resource('transporters', TransporterController::class)
        ->only(['index', 'create', 'store', 'edit', 'update'])
        ->parameters(['transporters' => 'driver'])
        ->middleware('can:transporters.view')
        ->middlewareFor(['create', 'store'], 'can:transporters.create');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
