<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('mail_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->text('value')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // Добавляем дефолтные настройки из .env
        DB::table('mail_settings')->insert([
            [
                'key' => 'from_address',
                'value' => env('MAIL_FROM_ADDRESS', 'noreply@buildlify.com'),
                'description' => 'Email адрес отправителя',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'from_name',
                'value' => env('MAIL_FROM_NAME', 'Buildlify'),
                'description' => 'Имя отправителя',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'smtp_host',
                'value' => env('MAIL_HOST', 'smtp.gmail.com'),
                'description' => 'SMTP хост',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'smtp_port',
                'value' => env('MAIL_PORT', '587'),
                'description' => 'SMTP порт',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'smtp_username',
                'value' => env('MAIL_USERNAME', ''),
                'description' => 'SMTP логин',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'smtp_password',
                'value' => env('MAIL_PASSWORD', ''),
                'description' => 'SMTP пароль',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'smtp_encryption',
                'value' => env('MAIL_ENCRYPTION', 'tls'),
                'description' => 'Тип шифрования (tls/ssl)',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('mail_settings');
    }
};
