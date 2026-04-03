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
        Schema::table('welcome_screen_settings', function (Blueprint $table) {
            // Удаляем старый foreign key на таблицу files
            $table->dropForeign(['media_id']);
            
            // Добавляем новый foreign key на таблицу attachments (Orchid)
            $table->foreign('media_id')
                ->references('id')
                ->on('attachments')
                ->onUpdate('cascade')
                ->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('welcome_screen_settings', function (Blueprint $table) {
            // Возвращаем обратно foreign key на таблицу files
            $table->dropForeign(['media_id']);
            
            $table->foreign('media_id')
                ->references('id')
                ->on('files')
                ->onUpdate('cascade')
                ->onDelete('set null');
        });
    }
};






