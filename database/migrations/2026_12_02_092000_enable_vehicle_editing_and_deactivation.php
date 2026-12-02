<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

return new class extends Migration
{
    public function up(): void
    {
        $edit = Permission::findOrCreate('vehicles.edit', 'web');
        $delete = Permission::findOrCreate('vehicles.delete', 'web');

        foreach (['administrator', 'manager'] as $roleName) {
            Role::where('name', $roleName)->where('guard_name', 'web')->first()?->givePermissionTo($edit, $delete);
        }
    }

    public function down(): void
    {
        $edit = Permission::where('name', 'vehicles.edit')->where('guard_name', 'web')->first();
        $delete = Permission::where('name', 'vehicles.delete')->where('guard_name', 'web')->first();

        foreach (['administrator', 'manager'] as $roleName) {
            $role = Role::where('name', $roleName)->where('guard_name', 'web')->first();
            if ($role) {
                if ($edit) $role->revokePermissionTo($edit);
                if ($delete) $role->revokePermissionTo($delete);
            }
        }
    }
};
