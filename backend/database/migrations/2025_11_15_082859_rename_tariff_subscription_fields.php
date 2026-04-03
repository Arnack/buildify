<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * 
     * Переименование полей в таблице tariffs:
     * - max_orders → max_leads (количество лидов/контактов за период)
     * - max_contacts → max_response_slots (количество одновременных откликов)
     */
    public function up(): void
    {
        Schema::table('tariffs', function (Blueprint $table) {
            // Переименовываем поля
            $table->renameColumn('max_orders', 'max_leads');
            $table->renameColumn('max_contacts', 'max_response_slots');
        });
        
        // Обновляем комментарии для PostgreSQL
        DB::statement("COMMENT ON COLUMN tariffs.max_leads IS 'Количество лидов (контактов), которые можно получить за период подписки'");
        DB::statement("COMMENT ON COLUMN tariffs.max_response_slots IS 'Количество одновременных безответных откликов (слотов)'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tariffs', function (Blueprint $table) {
            // Возвращаем старые названия
            $table->renameColumn('max_leads', 'max_orders');
            $table->renameColumn('max_response_slots', 'max_contacts');
        });
        
        // Возвращаем старые комментарии для PostgreSQL
        DB::statement("COMMENT ON COLUMN tariffs.max_orders IS 'Макс. одновременных заказов'");
        DB::statement("COMMENT ON COLUMN tariffs.max_contacts IS 'Макс. количество открытых контактов'");
    }
};
