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
        Schema::table('design_image_generations', function (Blueprint $table) {
            $table->string('init_image_path')->nullable()->after('image_count');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('design_image_generations', function (Blueprint $table) {
            $table->dropColumn('init_image_path');
        });
    }
};
