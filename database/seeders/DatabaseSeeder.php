<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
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
            TransporterSeeder::class,
        ]);
    }
}
