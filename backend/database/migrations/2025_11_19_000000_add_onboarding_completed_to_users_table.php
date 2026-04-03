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
            // Добавляем флаг завершения онбординга
            // TRUE = пользователь прошел все 4 шага и сделал первый отклик
            // FALSE = нужно показывать экран онбординга
            $table->boolean('onboarding_completed')->default(false)->after('partner_id');
            
            // Добавляем timestamp когда онбординг был завершен
            $table->timestamp('onboarding_completed_at')->nullable()->after('onboarding_completed');
        });
        
        // Миграция данных: помечаем как завершенных тех, у кого есть отклики
        DB::statement("
            UPDATE users 
            SET onboarding_completed = true, 
                onboarding_completed_at = NOW()
            WHERE id IN (
                SELECT DISTINCT executor_id 
                FROM order_responses 
                WHERE executor_id IS NOT NULL
            )
        ");
        
        \Log::info('✅ Onboarding migration completed: marked existing executors with responses as onboarding_completed');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['onboarding_completed', 'onboarding_completed_at']);
        });
    }
};

