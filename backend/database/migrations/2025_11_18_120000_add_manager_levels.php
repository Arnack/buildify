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
        // Добавляем поля для системы уровней менеджера
        Schema::table('partners', function (Blueprint $table) {
            // Уровень менеджера (1, 2, 3)
            $table->integer('manager_level')->default(1)->after('partner_level');
            
            // Совокупный доход всех партнёров (в филсах)
            $table->bigInteger('total_partners_revenue_fils')->default(0)->after('manager_level');
            
            // Текущая ставка вознаграждения (10.00, 15.00, 20.00)
            $table->decimal('current_reward_rate', 5, 2)->default(10.00)->after('total_partners_revenue_fils');
            
            // Бонус за активность (+5.00 если активен)
            $table->decimal('activity_bonus_rate', 5, 2)->default(0.00)->after('current_reward_rate');
        });

        // Таблица истории изменений уровней
        Schema::create('manager_level_history', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('manager_id');
            $table->integer('old_level');
            $table->integer('new_level');
            $table->decimal('old_rate', 5, 2);
            $table->decimal('new_rate', 5, 2);
            $table->decimal('revenue_at_change', 12, 2);
            $table->timestamps();
            
            // Foreign key
            $table->foreign('manager_id')->references('id')->on('partners')->onDelete('cascade');
            
            // Индексы
            $table->index('manager_id');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('manager_level_history');
        
        Schema::table('partners', function (Blueprint $table) {
            $table->dropColumn([
                'manager_level',
                'total_partners_revenue_fils',
                'current_reward_rate',
                'activity_bonus_rate',
            ]);
        });
    }
};





