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
            // Удаляем неиспользуемые поля после рефакторинга
            $table->dropColumn([
                'full_address',
                'housing_condition',
                'housing_preparation_level',
                'bathroom_type',
                'work_time',
                'start_date',
                'start_time',
                'end_date',
                'end_time',
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Восстанавливаем поля если нужно откатить миграцию
            $table->string('full_address')->nullable();
            $table->string('housing_condition')->nullable();
            $table->string('housing_preparation_level')->nullable();
            $table->string('bathroom_type')->nullable();
            $table->string('work_time')->nullable();
            $table->date('start_date')->nullable();
            $table->string('start_time')->nullable();
            $table->date('end_date')->nullable();
            $table->string('end_time')->nullable();
        });
    }
};
