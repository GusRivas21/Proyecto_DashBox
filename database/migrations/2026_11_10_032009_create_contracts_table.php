
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contracts', function (Blueprint $table) {
            $table->id();

            $table->foreignId('company_id')
                ->constrained('companies')
                ->cascadeOnUpdate()
                ->restrictOnDelete();

            $table->string('title', 150);
            $table->text('description')->nullable();

            $table->date('start_date');
            $table->date('end_date');

            $table->decimal('amount', 12, 2);

            $table->string('payment_frequency', 20)
                ->default('monthly');

            $table->string('status', 20)
                ->default('active');

            $table->timestamps();
            $table->softDeletes();

            $table->index(['company_id', 'start_date', 'end_date']);
            $table->index('status');
        });

        DB::statement("
            ALTER TABLE contracts
            ADD CONSTRAINT chk_contracts_dates
            CHECK (end_date >= start_date)
        ");

        DB::statement("
            ALTER TABLE contracts
            ADD CONSTRAINT chk_contracts_amount
            CHECK (amount > 0)
        ");

        DB::statement("
            ALTER TABLE contracts
            ADD CONSTRAINT chk_contracts_status
            CHECK (status IN ('active', 'expired', 'cancelled'))
        ");

        DB::statement("
            ALTER TABLE contracts
            ADD CONSTRAINT chk_contracts_frequency
            CHECK (payment_frequency IN (
                'single', 'monthly', 'quarterly', 'annual'
            ))
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('contracts');
    }
};
