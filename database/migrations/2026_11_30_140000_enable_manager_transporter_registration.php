<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

return new class extends Migration
{
    public function up(): void
    {
        $permission = Permission::findOrCreate('transporters.create', 'web');
        Role::where('name', 'manager')->where('guard_name', 'web')->first()?->givePermissionTo($permission);
    }

    public function down(): void
    {
        $permission = Permission::where('name', 'transporters.create')->where('guard_name', 'web')->first();
        if ($permission) {
            Role::where('name', 'manager')->where('guard_name', 'web')->first()?->revokePermissionTo($permission);
        }
    }
};
