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
        Schema::table('orders', function (Blueprint $table) {
            // Удаляем старые данные, чтобы избежать ошибок при изменении типа
            \DB::table('orders')->truncate();
        });
        
        Schema::table('orders', function (Blueprint $table) {
            // Удаляем старые колонки
            $table->dropColumn('work_direction');
            $table->dropColumn('work_type');
        });
        
        Schema::table('orders', function (Blueprint $table) {
            // Создаем новые колонки как unsignedBigInteger
            $table->unsignedBigInteger('work_direction')->after('title');
            $table->unsignedBigInteger('work_type')->after('work_direction');
            
            // Добавляем внешние ключи
            $table->foreign('work_direction')
                ->references('id')
                ->on('work_directions')
                ->onDelete('restrict');
                
            $table->foreign('work_type')
                ->references('id')
                ->on('work_types')
                ->onDelete('restrict');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Удаляем внешние ключи
            $table->dropForeign(['work_direction']);
            $table->dropForeign(['work_type']);
            
            // Возвращаем тип колонок обратно к string
            $table->string('work_direction')->change();
            $table->string('work_type')->change();
        });
    }
};
