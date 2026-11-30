<?php

namespace Database\Seeders;

use App\Models\Driver;
use App\Models\Manager;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TransporterSeeder extends Seeder
{
    public function run(): void
    {
        $manager = Manager::query()->orderBy('id')->first();

        if (! $manager) {
            $this->command?->warn('No hay gerentes registrados. Crea primero el gerente y vuelve a correr este seeder.');

            return;
        }

        // Para agregar más transportistas, duplica un bloque con otro correo, documento y placa
        $transporters = [
            [
                'email'          => 'transportista@dashbox.test',
                'first_name'     => 'Carlos',
                'last_name'      => 'Pérez',
                'national_id'    => '04567891-2',
                'license_number' => '0614-150490-101-3',
                'phone'          => '7000-0001',
                'vehicle'        => [
                    'plate'    => 'P-108-921',
                    'brand'    => 'Hyundai',
                    'model'    => 'H100',
                    'year'     => 2022,
                    'capacity' => 1.5,
                ],
            ],
        ];

        DB::transaction(function () use ($transporters, $manager) {
            foreach ($transporters as $t) {
                // Usuario con el que inicia sesión
                $user = User::firstOrCreate(
                    ['email' => $t['email']],
                    [
                        'name'     => "{$t['first_name']} {$t['last_name']}",
                        'password' => 'password',
                    ],
                );

                $user->forceFill([
                    'email_verified_at' => $user->email_verified_at ?? now(),
                ])->save();

                $user->syncRoles('transporter');

                // Vehículo (pertenece al gerente)
                $vehicle = Vehicle::firstOrCreate(
                    ['plate' => $t['vehicle']['plate']],
                    [
                        'manager_id' => $manager->id,
                        'brand'      => $t['vehicle']['brand'],
                        'model'      => $t['vehicle']['model'],
                        'year'       => $t['vehicle']['year'],
                        'capacity'   => $t['vehicle']['capacity'],
                        'status'     => 'available',
                    ],
                );

                // Transportista: su id es el mismo del usuario
                $driver = Driver::withTrashed()->find($user->id) ?? new Driver();
                $driver->id = $user->id;
                $driver->deleted_at = null;
                $driver->fill([
                    'vehicle_id'     => $vehicle->id,
                    'zone_id'        => $manager->zone_id,
                    'manager_id'     => $manager->id,
                    'first_name'     => $t['first_name'],
                    'last_name'      => $t['last_name'],
                    'national_id'    => $t['national_id'],
                    'license_number' => $t['license_number'],
                    'phone'          => $t['phone'],
                ])->save();
            }
        });
    }
}