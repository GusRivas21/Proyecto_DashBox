<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

return new class extends Migration
{
    public function up(): void
    {
        $view = Permission::findOrCreate('vehicles.view', 'web');
        $create = Permission::findOrCreate('vehicles.create', 'web');

        Role::where('name', 'administrator')->where('guard_name', 'web')->first()?->givePermissionTo($view, $create);
        Role::where('name', 'manager')->where('guard_name', 'web')->first()?->givePermissionTo($view, $create);
    }

    public function down(): void
    {
        $view = Permission::where('name', 'vehicles.view')->where('guard_name', 'web')->first();
        $create = Permission::where('name', 'vehicles.create')->where('guard_name', 'web')->first();

        foreach (['administrator', 'manager'] as $roleName) {
            $role = Role::where('name', $roleName)->where('guard_name', 'web')->first();
            if ($role) {
                if ($view) $role->revokePermissionTo($view);
                if ($create) $role->revokePermissionTo($create);
            }
        }

        $view?->delete();
        $create?->delete();
    }
};
