<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVehicleRequest;
use App\Http\Requests\UpdateVehicleRequest;
use App\Models\Manager;
use App\Models\Vehicle;
use App\Services\VehicleService;
use DomainException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Inertia\Inertia;
use Inertia\Response;

class VehicleController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('can:vehicles.view', only: ['index']),
            new Middleware('can:vehicles.create', only: ['create', 'store']),
            new Middleware('can:vehicles.edit', only: ['edit', 'update']),
            new Middleware('can:vehicles.delete', only: ['destroy']),
        ];
    }

    public function index(Request $request, VehicleService $service): Response
    {
        $managerId = $request->user()->hasRole('manager') ? $request->user()->getKey() : null;
        $search = trim((string) $request->query('search', ''));
        $vehicles = $service->paginate($managerId, $search)->withQueryString()
            ->through(fn (Vehicle $vehicle) => [
                'id' => $vehicle->id,
                'plate' => $vehicle->plate,
                'brand' => $vehicle->brand,
                'model' => $vehicle->model,
                'year' => $vehicle->year,
                'capacity' => $vehicle->capacity,
                'status' => $vehicle->status,
                'manager' => $vehicle->manager
                    ? $vehicle->manager->first_name.' '.$vehicle->manager->last_name
                    : null,
                'can_deactivate' => $vehicle->status !== 'assigned' && ! $vehicle->drivers_exists,
            ]);

        return Inertia::render('vehicles/index', [
            'vehicles' => $vehicles,
            'filters' => ['search' => $search],
        ]);
    }

    public function create(Request $request, VehicleService $service): Response
    {
        $isManager = $request->user()->hasRole('manager');
        $manager = $isManager ? Manager::query()->findOrFail($request->user()->getKey()) : null;

        return Inertia::render('vehicles/create', [
            'managers' => $isManager ? [] : $service->managerOptions(),
            'managerId' => $manager?->id,
        ]);
    }

    public function store(StoreVehicleRequest $request, VehicleService $service): RedirectResponse
    {
        $data = $request->validated();
        if ($request->user()->hasRole('manager')) {
            $data['manager_id'] = $request->user()->getKey();
        }

        $service->register($data);

        return to_route('vehicles.index')->with('success', 'Camión registrado correctamente y disponible para asignación.');
    }

    public function edit(Request $request, Vehicle $vehicle, VehicleService $service): Response
    {
        $this->authorizeManagerScope($request, $vehicle);
        $vehicle = $service->findActive($vehicle->id);

        return Inertia::render('vehicles/edit', [
            'vehicle' => $vehicle->only(['id', 'plate', 'brand', 'model', 'year', 'capacity']),
        ]);
    }

    public function update(UpdateVehicleRequest $request, Vehicle $vehicle, VehicleService $service): RedirectResponse
    {
        $this->authorizeManagerScope($request, $vehicle);
        $service->update($vehicle, $request->validated());

        return to_route('vehicles.index')->with('success', 'Vehículo actualizado correctamente.');
    }

    public function destroy(Request $request, Vehicle $vehicle, VehicleService $service): RedirectResponse
    {
        $this->authorizeManagerScope($request, $vehicle);

        try {
            $service->deactivate($vehicle);

            return back()->with('success', 'Vehículo dado de baja correctamente.');
        } catch (DomainException $error) {
            return back()->with('error', $error->getMessage());
        }
    }

    private function authorizeManagerScope(Request $request, Vehicle $vehicle): void
    {
        if ($request->user()->hasRole('manager')) {
            abort_unless($vehicle->manager_id === $request->user()->getKey(), 403);
        }
    }
}
