<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deal_executors', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('deal_id'); // references orders.id
            $table->unsignedBigInteger('executor_id')->nullable(); // users.id (Executor)
            $table->string('company_name');
            $table->string('phone');
            $table->decimal('estimate_amount', 12, 2)->default(0);
            $table->string('estimate_file_url')->nullable();
            $table->string('estimate_link')->nullable();
            $table->boolean('is_selected')->default(false);
            $table->boolean('is_manual')->default(false);
            $table->timestamps();

            $table->foreign('deal_id')->references('id')->on('orders')->onDelete('cascade');
            $table->foreign('executor_id')->references('id')->on('users')->onDelete('set null');

            $table->index(['deal_id']);
            $table->index(['executor_id']);
            $table->index(['deal_id', 'is_selected']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deal_executors');
    }
};


