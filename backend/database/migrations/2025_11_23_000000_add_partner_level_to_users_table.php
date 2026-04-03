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
        Schema::table('users', function (Blueprint $table) {
            // Добавляем partner_level: 1 = Manager, 2 = Partner, null = не партнёр
            $table->tinyInteger('partner_level')->nullable()->after('type');
            
            // Добавляем индекс для быстрого поиска
            $table->index(['type', 'partner_level']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['type', 'partner_level']);
            $table->dropColumn('partner_level');
        });
    }
};
