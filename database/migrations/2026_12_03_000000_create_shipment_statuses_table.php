<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipment_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('label', 50);
            $table->timestamps();
        });

        DB::table('shipment_statuses')->insert([
            ['code' => 'registered', 'label' => 'Pendiente', 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'assigned', 'label' => 'Asignado', 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'in_transit', 'label' => 'En camino', 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'delivered', 'label' => 'Entregado', 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'returned', 'label' => 'Devuelto', 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'cancelled', 'label' => 'Cancelado', 'created_at' => now(), 'updated_at' => now()],
        ]);

        Schema::table('shipments', function (Blueprint $table) {
            $table->foreignId('shipment_status_id')->nullable()->after('cargo_type')->constrained('shipment_statuses')->cascadeOnUpdate()->restrictOnDelete();
            $table->index('shipment_status_id');
        });

        foreach (DB::table('shipments')->get() as $shipment) {
            $statusId = DB::table('shipment_statuses')->where('code', $shipment->status)->value('id');
            if ($statusId) {
                DB::table('shipments')->where('id', $shipment->id)->update(['shipment_status_id' => $statusId]);
            } else {
                $registeredId = DB::table('shipment_statuses')->where('code', 'registered')->value('id');
                DB::table('shipments')->where('id', $shipment->id)->update(['shipment_status_id' => $registeredId]);
            }
        }

        Schema::table('shipments', function (Blueprint $table) {
            $table->unsignedBigInteger('shipment_status_id')->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('shipments', function (Blueprint $table) {
            $table->dropForeign(['shipment_status_id']);
            $table->dropColumn('shipment_status_id');
        });

        Schema::dropIfExists('shipment_statuses');
    }
};
