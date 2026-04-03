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
        // Удаляем старый внешний ключ (если существует)
        try {
            Schema::table('partners', function (Blueprint $table) {
                $table->dropForeign('partners_manager_id_foreign');
            });
        } catch (\Exception $e) {
            // Ключ уже удалён или не существует
        }

        // Добавляем правильный внешний ключ, который ссылается на managers
        Schema::table('partners', function (Blueprint $table) {
            $table->foreign('manager_id')
                  ->references('id')
                  ->on('managers')  // ✅ Правильная таблица
                  ->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Удаляем новый внешний ключ
        Schema::table('partners', function (Blueprint $table) {
            $table->dropForeign(['manager_id']);
        });

        // Восстанавливаем старый внешний ключ
        Schema::table('partners', function (Blueprint $table) {
            $table->foreign('manager_id')
                  ->references('id')
                  ->on('managers')
                  ->onDelete('set null');
        });
    }
};
