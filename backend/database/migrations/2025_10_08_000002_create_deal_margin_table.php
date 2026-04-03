<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deal_margin', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('deal_id'); // references orders.id
            $table->unsignedBigInteger('selected_executor_id'); // references deal_executors.id
            $table->decimal('project_budget', 12, 2)->default(0);
            $table->unsignedTinyInteger('commission_percent')->default(0);
            $table->decimal('margin_amount', 12, 2)->default(0);
            $table->timestamps();

            $table->foreign('deal_id')->references('id')->on('orders')->onDelete('cascade');
            $table->foreign('selected_executor_id')->references('id')->on('deal_executors')->onDelete('cascade');

            $table->unique(['deal_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deal_margin');
    }
};


