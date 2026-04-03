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
        Schema::table('design_image_generations', function (Blueprint $table) {
            // Добавляем счетчик готовых изображений для Progressive Loading
            $table->integer('images_generated')->default(0)->after('image_count');
            
            // Добавляем путь к init_image (если не был добавлен ранее)
            if (!Schema::hasColumn('design_image_generations', 'init_image_path')) {
                $table->text('init_image_path')->nullable()->after('style');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('design_image_generations', function (Blueprint $table) {
            $table->dropColumn('images_generated');
            
            if (Schema::hasColumn('design_image_generations', 'init_image_path')) {
                $table->dropColumn('init_image_path');
            }
        });
    }
};
