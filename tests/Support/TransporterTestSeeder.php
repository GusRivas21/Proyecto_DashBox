<?php

namespace Tests\Support;

use Database\Seeders\AdministratorSeeder;
use Database\Seeders\CompanySeeder;
use Database\Seeders\DriverSeeder;
use Database\Seeders\ManagerSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\UserSeeder;
use Database\Seeders\ZoneSeeder;
use Illuminate\Database\Seeder;

final class TransporterTestSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            ZoneSeeder::class,
            UserSeeder::class,
            AdministratorSeeder::class,
            ManagerSeeder::class,
            CompanySeeder::class,
            DriverSeeder::class,
        ]);
    }
}
