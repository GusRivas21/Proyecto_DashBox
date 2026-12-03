<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
class RolePermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [

            // Dashboard
            'dashboard.view',

            // Users
            'users.view',
            'users.create',
            'users.edit',
            'users.delete',

            // Administrators
            'administrators.view',
            'administrators.create',
            'administrators.edit',
            'administrators.delete',

            // Managers
            'managers.view',
            'managers.create',
            'managers.edit',
            'managers.delete',
            'managers.activate',

            // Companies
            'companies.view',
            'companies.create',
            'companies.edit',
            'companies.deactivate',
            'companies.activate',

            //Contracts
            'contracts.view',
            'contracts.create',
            'contracts.update',
            'contracts.delete',
            'contracts.cancel',

            // Transporters
            'transporters.view',
            'transporters.create',
            'transporters.edit',
            'transporters.delete',

            // Vehicles
            'vehicles.view',
            'vehicles.create',
            'vehicles.edit',
            'vehicles.delete',

            // Recipients
            'recipients.view',
            'recipients.create',
            'recipients.edit',
            'recipients.delete',
            'recipients.activate',

            // Shipments
            'unassignedShipments.view',
            'assignedShipments.view',
            'shipments.view',
            'shipments.create',
            'shipments.edit',
            'shipments.assign',
            'shipments.update_status',
            'shipments.request_return',
            'shipments.return',
            'shipments.delete',

            // Deliveries
            'deliveries.view',
            'deliveries.create',

            // Reports and History
            'reports.view',
            'reports.generate',

            // Emergency
            'emergency.view',
            'emergency.edit',

            // Audit
            'audit-logs.view',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate([
                'name' => $permission,
                'guard_name' => 'web',
            ]);
        }

        // ADMINISTRATOR
        $administrator = Role::firstOrCreate([
            'name' => 'administrator',
            'guard_name' => 'web',
        ]);

        $administrator->syncPermissions([
            'dashboard.view',
            'companies.view',
            'companies.create',
            'companies.edit',
            'companies.deactivate',
            'companies.activate',
            'managers.view',
            'managers.create',
            'managers.edit',
            'managers.delete',
            'managers.activate',
            'reports.view',
            'emergency.view',
            'emergency.edit',
            'audit-logs.view',
            'contracts.view',
            'contracts.create',
            'contracts.update',
            'contracts.delete',
            'contracts.cancel',
            'vehicles.view',
            'vehicles.create',
            'vehicles.edit',
            'vehicles.delete',
        ]);

        // MANAGER
        $manager = Role::firstOrCreate([
            'name' => 'manager',
            'guard_name' => 'web',
        ]);

        $manager->syncPermissions([
            'dashboard.view',

            'transporters.view',
            'transporters.edit',
            'transporters.create',
            'vehicles.view',
            'vehicles.create',
            'vehicles.edit',
            'vehicles.delete',

            'unassignedShipments.view',
            'shipments.edit',
            'shipments.assign',
            'shipments.update_status',
            'shipments.return',

            'emergency.view',
            'emergency.edit',
            'reports.view',
            'reports.generate',
        ]);

        // COMPANY
        $company = Role::firstOrCreate([
            'name' => 'company',
            'guard_name' => 'web',
        ]);

        $company->syncPermissions([
            'dashboard.view',

            'recipients.view',
            'recipients.create',
            'recipients.edit',
            'recipients.delete',
            'recipients.activate',

            'shipments.view',
            'shipments.create',
            'shipments.delete',
        ]);

        // TRANSPORTER
        $transporter = Role::firstOrCreate([
            'name' => 'transporter',
            'guard_name' => 'web',
        ]);

        $transporter->syncPermissions([
            'dashboard.view',
            'assignedShipments.view',
            'shipments.update_status',
            'shipments.request_return',
            'deliveries.view',
            'deliveries.create'
        ]);

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
    }
}
