<?php

namespace App\Services;

use App\Models\Manager;
use App\Models\Vehicle;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Arr;
use DomainException;

class VehicleService
{
    public function paginate(?int $managerId, string $search = '', int $perPage = 10): LengthAwarePaginator
    {
        return Vehicle::query()
            ->with('manager:id,first_name,last_name')
            ->withExists('drivers')
            ->when($managerId !== null, fn ($query) => $query->where('manager_id', $managerId))
            ->when($search !== '', fn ($query) => $query->where(fn ($matches) => $matches
                ->whereRaw('LOWER(plate) LIKE ?', ['%'.mb_strtolower($search).'%'])
                ->orWhereRaw('LOWER(brand) LIKE ?', ['%'.mb_strtolower($search).'%'])
                ->orWhereRaw('LOWER(model) LIKE ?', ['%'.mb_strtolower($search).'%'])))
            ->orderBy('plate')
            ->paginate($perPage);
    }

    /** @param array<string, mixed> $data */
    public function register(array $data): Vehicle
    {
        return Vehicle::query()->create([
            ...Arr::only($data, ['manager_id', 'plate', 'brand', 'model', 'year', 'capacity']),
            'status' => 'available',
        ]);
    }

    public function findActive(int $id): Vehicle
    {
        return Vehicle::query()->findOrFail($id);
    }

    /** @param array<string, mixed> $data */
    public function update(Vehicle $vehicle, array $data): Vehicle
    {
        $vehicle->update(Arr::only($data, ['plate', 'brand', 'model', 'year', 'capacity']));

        return $vehicle->refresh();
    }

    public function deactivate(Vehicle $vehicle): void
    {
        if ($vehicle->status === 'assigned' || $vehicle->drivers()->exists()) {
            throw new DomainException('No se puede dar de baja: el vehículo está asignado a un transportista.');
        }

        $vehicle->delete();
    }

    /** @return array<int, array{id: int, label: string}> */
    public function managerOptions(): array
    {
        return Manager::query()
            ->with('zone:id,department,district')
            ->orderBy('first_name')->orderBy('last_name')
            ->get()
            ->map(fn (Manager $manager) => [
                'id' => $manager->id,
                'label' => $manager->first_name.' '.$manager->last_name.' · '.$manager->zone?->district,
            ])->all();
    }
}
