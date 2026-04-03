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
        Schema::table('verifications', function (Blueprint $table) {
            // Добавляем поле для времени истечения кода (по умолчанию 15 минут)
            $table->timestamp('expires_at')->nullable()->after('code');
            
            // Добавляем индекс для быстрого поиска по email и expires_at
            $table->index(['email', 'expires_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('verifications', function (Blueprint $table) {
            $table->dropIndex(['email', 'expires_at']);
            $table->dropColumn('expires_at');
        });
    }
};
