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
            $table->string('key')->nullable()->change();
        });
        
        Schema::table('work_types', function (Blueprint $table) {
            $table->string('key')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('work_directions', function (Blueprint $table) {
            $table->string('key')->nullable(false)->change();
        });
        
        Schema::table('work_types', function (Blueprint $table) {
            $table->string('key')->nullable(false)->change();
        });
    }
};
