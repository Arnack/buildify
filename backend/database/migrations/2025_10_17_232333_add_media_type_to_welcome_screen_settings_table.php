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
        Schema::table('welcome_screen_settings', function (Blueprint $table) {
            $table->string('media_type')->default('image')->after('media_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('welcome_screen_settings', function (Blueprint $table) {
            $table->dropColumn('media_type');
        });
    }
};


