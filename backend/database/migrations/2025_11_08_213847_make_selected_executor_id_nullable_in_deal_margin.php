<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('deal_margin', function (Blueprint $table) {
            $table->unsignedBigInteger('selected_executor_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('deal_margin', function (Blueprint $table) {
            $table->unsignedBigInteger('selected_executor_id')->nullable(false)->change();
        });
    }
};
