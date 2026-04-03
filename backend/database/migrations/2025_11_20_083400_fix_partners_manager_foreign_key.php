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
        // Удаляем неправильный foreign key
        Schema::table('partners', function (Blueprint $table) {
            $table->dropForeign('partners_manager_id_foreign');
        });

        // Добавляем правильный foreign key, который ссылается на managers
        Schema::table('partners', function (Blueprint $table) {
            $table->foreign('manager_id')
                  ->references('id')
                  ->on('managers')
                  ->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Удаляем правильный foreign key
        Schema::table('partners', function (Blueprint $table) {
            $table->dropForeign(['manager_id']);
        });

        // Восстанавливаем неправильный (для отката)
        Schema::table('partners', function (Blueprint $table) {
            $table->foreign('manager_id')
                  ->references('id')
                  ->on('partners')
                  ->onDelete('set null');
        });
    }
};

