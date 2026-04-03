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
        Schema::create('mediator_deals', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('order_id');
            $table->unsignedBigInteger('mediator_id');
            $table->unsignedBigInteger('executor_id')->nullable();
            $table->decimal('project_budget', 10, 2)->default(0);
            $table->decimal('commission_percent', 5, 2)->default(0);
            $table->decimal('commission_amount', 10, 2)->default(0);
            $table->enum('status', ['in_progress', 'completed_success', 'completed_failed', 'cancelled'])->default('in_progress');
            $table->text('notes')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->text('closed_reason')->nullable();
            $table->timestamps();

            $table->foreign('order_id')->references('id')->on('orders')->onDelete('cascade');
            $table->foreign('mediator_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('executor_id')->references('id')->on('users')->onDelete('cascade');
            $table->index(['status', 'mediator_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('mediator_deals');
    }
};
