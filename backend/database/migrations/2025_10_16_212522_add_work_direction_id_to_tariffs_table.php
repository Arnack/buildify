<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('tariffs', function (Blueprint $table) {
            $table->foreignId('work_direction_id')
                ->nullable()
                ->after('is_test')
                ->constrained('work_directions')
                ->onDelete('set null')
                ->comment('ID направления работ, для которого применяется этот тариф');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tariffs', function (Blueprint $table) {
            $table->dropForeign(['work_direction_id']);
            $table->dropColumn('work_direction_id');
        });
    }
};
