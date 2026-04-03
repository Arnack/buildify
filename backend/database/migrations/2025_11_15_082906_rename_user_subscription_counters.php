<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * 
     * Переименование полей в таблице users:
     * - used_orders_count → used_leads_count (количество использованных лидов)
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Переименовываем поле
            $table->renameColumn('used_orders_count', 'used_leads_count');
        });
        
        // Обновляем комментарий для PostgreSQL
        DB::statement("COMMENT ON COLUMN users.used_leads_count IS 'Количество полученных контактов (лидов) за текущий период подписки'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Возвращаем старое название
            $table->renameColumn('used_leads_count', 'used_orders_count');
        });
        
        // Возвращаем старый комментарий для PostgreSQL
        DB::statement("COMMENT ON COLUMN users.used_orders_count IS 'Количество использованных заказов в текущем периоде подписки'");
    }
};
