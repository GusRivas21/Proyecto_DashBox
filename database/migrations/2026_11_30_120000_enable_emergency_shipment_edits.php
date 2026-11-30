<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('shipments', function (Blueprint $table) {
            $table->string('delivery_address', 255)->nullable();
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->json('changes')->nullable();
        });

        $view = Permission::findOrCreate('emergency.view', 'web');
        $edit = Permission::findOrCreate('emergency.edit', 'web');
        Role::where('guard_name', 'web')->where('name', 'administrator')->first()?->givePermissionTo($edit);
        Role::where('guard_name', 'web')->where('name', 'manager')->first()?->givePermissionTo($view, $edit);
    }

    public function down(): void
    {
        $view = Permission::findByName('emergency.view', 'web');
        $edit = Permission::findByName('emergency.edit', 'web');
        Role::where('guard_name', 'web')->where('name', 'administrator')->first()?->revokePermissionTo($edit);
        $manager = Role::where('guard_name', 'web')->where('name', 'manager')->first();
        $manager?->revokePermissionTo($view);
        $manager?->revokePermissionTo($edit);

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropColumn('changes');
        });

        Schema::table('shipments', function (Blueprint $table) {
            $table->dropColumn('delivery_address');
        });
    }
};
