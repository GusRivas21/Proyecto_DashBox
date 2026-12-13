<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contract_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('label', 50);
            $table->timestamps();
        });

        DB::table('contract_statuses')->insert([
            ['code' => 'active', 'label' => 'Vigente', 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'expired', 'label' => 'Vencido', 'created_at' => now(), 'updated_at' => now()],
            ['code' => 'cancelled', 'label' => 'Cancelado', 'created_at' => now(), 'updated_at' => now()],
        ]);

        Schema::table('contracts', function (Blueprint $table) {
            $table->foreignId('contract_status_id')->nullable()->after('payment_frequency')->constrained('contract_statuses')->cascadeOnUpdate()->restrictOnDelete();
            $table->index('contract_status_id');
        });

        foreach (DB::table('contracts')->get() as $contract) {
            $statusId = DB::table('contract_statuses')->where('code', $contract->status)->value('id');
            if ($statusId) {
                DB::table('contracts')->where('id', $contract->id)->update(['contract_status_id' => $statusId]);
            } else {
                $activeId = DB::table('contract_statuses')->where('code', 'active')->value('id');
                DB::table('contracts')->where('id', $contract->id)->update(['contract_status_id' => $activeId]);
            }
        }

        DB::statement("ALTER TABLE contracts ALTER COLUMN contract_status_id SET NOT NULL");

        DB::statement("DROP INDEX IF EXISTS contracts_status_index");
        DB::statement("DROP INDEX IF EXISTS contracts_status_idx");

        Schema::table('contracts', function (Blueprint $table) {
            $table->dropColumn('status');
        });

        DB::statement("ALTER TABLE contracts DROP CONSTRAINT IF EXISTS chk_contracts_status");
    }

    public function down(): void
    {
        Schema::table('contracts', function (Blueprint $table) {
            $table->dropForeign(['contract_status_id']);
            $table->dropColumn('contract_status_id');
        });

        Schema::table('contracts', function (Blueprint $table) {
            $table->string('status', 20)->default('active')->after('payment_frequency');
        });
        DB::statement("CREATE INDEX contracts_status_index ON contracts (status)");

        DB::statement("
            ALTER TABLE contracts
            ADD CONSTRAINT chk_contracts_status
            CHECK (status IN ('active', 'expired', 'cancelled'))
        ");

        Schema::dropIfExists('contract_statuses');
    }
};
