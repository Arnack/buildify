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
        Schema::table('work_directions', function (Blueprint $table) {
            $table->string('color', 7)->nullable()->after('icon')->comment('Hex color code (e.g. #FF6B35)');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('work_directions', function (Blueprint $table) {
            $table->dropColumn('color');
        });
    }
};
