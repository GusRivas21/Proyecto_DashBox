<?php

namespace App\Services;

use App\Models\Driver;
use App\Models\Manager;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class TransporterService
{
    protected AuditService $audit;

    public function __construct(AuditService $audit)
    {
        $this->audit = $audit;
    }
    /** @return array<string, mixed> */
    public function options(int $zoneId, ?Driver $driver = null): array
    {
        $managers = Manager::query()->where('zone_id', $zoneId)
            ->orderBy('first_name')->orderBy('last_name')->get();

        if ($driver?->manager && ! $managers->contains('id', $driver->manager_id)) {
            $managers->push($driver->manager);
        }

        $vehicles = Vehicle::whereHas('manager', fn ($query) => $query->where('zone_id', $zoneId))
            ->where('status', 'available')->whereDoesntHave('drivers')
            ->orderBy('plate')->get();

        if ($driver?->vehicle && ! $vehicles->contains('id', $driver->vehicle_id)) {
            $vehicles->push($driver->vehicle);
        }

        return [
            'zones' => [],
            'managers' => $managers->map(fn (Manager $manager) => [
                'id' => $manager->id,
                'label' => $manager->first_name.' '.$manager->last_name,
            ])->values(),
            'vehicles' => $vehicles->map(fn (Vehicle $vehicle) => [
                'id' => $vehicle->id,
                'label' => $vehicle->plate.' · '.$vehicle->brand.' '.$vehicle->model,
                'status' => $vehicle->status,
            ])->values(),
        ];
    }

    /** @param array<string, mixed> $data */
    public function register(int $managerId, array $data): void
    {
        DB::transaction(function () use ($managerId, $data) {
            // Use the same lock as editing so checks for legacy formats and writes stay together.
            DB::statement('LOCK TABLE drivers IN SHARE ROW EXCLUSIVE MODE');

            $assigneeId = (int) $data['manager_id'];
            $managers = Manager::query()->whereKey([$managerId, $assigneeId])
                ->orderBy('id')->sharedLock()->get()->keyBy('id');
            $manager = $managers->get($managerId);
            abort_unless($manager, 403);

            if (isset($data['zone_id']) && (int) $data['zone_id'] !== $manager->zone_id) {
                throw ValidationException::withMessages(['zone_id' => 'Solo podés registrar transportistas de tu zona.']);
            }
            if ($managers->get($assigneeId)?->zone_id !== $manager->zone_id) {
                throw ValidationException::withMessages(['manager_id' => 'Seleccioná un gerente activo de esta zona.']);
            }

            $this->checkDuplicates($data);
            if (User::withTrashed()->whereRaw('lower(email) = ?', [$data['email']])->exists()) {
                throw ValidationException::withMessages(['email' => 'Ya existe una cuenta con este correo.']);
            }

            $vehicleId = isset($data['vehicle_id']) ? (int) $data['vehicle_id'] : null;
            if ($vehicleId !== null) {
                $this->updateVehicles($manager->zone_id, $vehicleId);
            }

            $user = User::withTrashed()->createOrFirst(
                ['email' => $data['email']],
                ['name' => $data['first_name'].' '.$data['last_name'], 'password' => Hash::make($data['password'])],
            );
            if (! $user->wasRecentlyCreated) {
                throw ValidationException::withMessages(['email' => 'Ya existe una cuenta con este correo.']);
            }

            $user->assignRole('transporter');
            $driver = $user->driver()->create([
                ...Arr::only($data, ['first_name', 'last_name', 'national_id', 'license_number', 'phone']),
                'zone_id' => $manager->zone_id,
                'manager_id' => $assigneeId,
                'vehicle_id' => $vehicleId,
            ]);
            if (! $driver->exists) {
                throw ValidationException::withMessages(['email' => 'No se pudo guardar el transportista y su cuenta. Intentalo nuevamente.']);
            }

            $this->audit->logCreated('transportista', $driver);
        }, 3);
    }

    /** @param array<string, mixed> $data */
    public function update(Driver $driver, int $managerId, array $data): void
    {
        DB::transaction(function () use ($driver, $managerId, $data) {
            // Existing phone formats cannot share a plain unique index; serialize the duplicate checks and write.
            DB::statement('LOCK TABLE drivers IN SHARE ROW EXCLUSIVE MODE');

            $current = Driver::query()->lockForUpdate()->findOrFail($driver->getKey());
            $manager = Manager::query()->lockForUpdate()->find($managerId);
            abort_unless($manager && $manager->zone_id === $current->zone_id, 403);

            $assigneeId = (int) $data['manager_id'];
            if ($assigneeId !== $current->manager_id
                && ! Manager::whereKey($assigneeId)->where('zone_id', $current->zone_id)->exists()) {
                throw ValidationException::withMessages(['manager_id' => 'Seleccioná un gerente activo de esta zona.']);
            }

            $this->checkDuplicates($data, $current);
            $previousVehicleId = $current->vehicle_id;
            $vehicleId = Arr::get($data, 'vehicle_id', $previousVehicleId);
            $vehicleId = $vehicleId === null ? null : (int) $vehicleId;

            if ($vehicleId !== $previousVehicleId) {
                $this->updateVehicles($current->zone_id, $vehicleId, $current);
            }

            $oldData = $current->only(['first_name', 'last_name', 'national_id', 'license_number', 'phone', 'manager_id', 'vehicle_id']);

            $current->update([
                ...Arr::only($data, ['first_name', 'last_name', 'national_id', 'license_number', 'phone']),
                'manager_id' => $assigneeId,
                'vehicle_id' => $vehicleId,
            ]);

            $current->user()->withTrashed()->firstOrFail()->update([
                'name' => $current->first_name.' '.$current->last_name,
            ]);

            $changes = [];
            foreach ($oldData as $key => $oldValue) {
                if ($current->$key != $oldValue) {
                    $changes[$key] = ['old' => $oldValue, 'new' => $current->$key];
                }
            }

            if (!empty($changes)) {
                $this->audit->logUpdated('transportista', $current, $changes);
            }
        });
    }

    /** @param array<string, mixed> $data */
    private function checkDuplicates(array $data, ?Driver $driver = null): void
    {
        $otherDrivers = Driver::withTrashed()->when($driver, fn ($query) => $query->whereKeyNot($driver->getKey()));
        $errors = [];

        if ((clone $otherDrivers)->whereRaw("replace(national_id, '-', '') = ?", [str_replace('-', '', $data['national_id'])])->exists()) {
            $errors['national_id'] = 'Ya existe un transportista con este documento.';
        }

        if ((clone $otherDrivers)->whereRaw('lower(license_number) = lower(?)', [$data['license_number']])->exists()) {
            $errors['license_number'] = 'Ya existe un transportista con esta licencia.';
        }

        $phoneDigits = preg_replace('/\D/', '', $data['phone']);
        if ((clone $otherDrivers)->whereRaw("regexp_replace(phone, '[^0-9]', '', 'g') = ?", [$phoneDigits])->exists()) {
            $errors['phone'] = 'Ya existe un transportista con este teléfono.';
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    private function updateVehicles(int $zoneId, ?int $vehicleId, ?Driver $driver = null): void
    {
        $vehicles = Vehicle::whereKey(array_filter([$driver?->vehicle_id, $vehicleId]))
            ->orderBy('id')->lockForUpdate()->get()->keyBy('id');

        if ($vehicleId !== null) {
            $vehicle = $vehicles->get($vehicleId);
            if (! $vehicle || $vehicle->status !== 'available'
                || ! $vehicle->manager()->where('zone_id', $zoneId)->exists()
                || $vehicle->drivers()->exists()) {
                throw ValidationException::withMessages(['vehicle_id' => 'Seleccioná un vehículo disponible de esta zona.']);
            }

            if (! $vehicle->update(['status' => 'assigned'])) {
                throw ValidationException::withMessages(['vehicle_id' => 'No se pudo asignar el vehículo. Intentalo nuevamente.']);
            }
        }

        $previous = $vehicles->get($driver?->vehicle_id);
        if ($driver && $previous?->status === 'assigned'
            && $previous->manager()->withTrashed()->where('zone_id', $zoneId)->exists()
            && ! $previous->drivers()->whereKeyNot($driver->getKey())->exists()) {
            $previous->update(['status' => 'available']);
        }
    }
}
