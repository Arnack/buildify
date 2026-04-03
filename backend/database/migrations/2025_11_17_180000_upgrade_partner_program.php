<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Добавляем partner_level в users (проверка ДО открытия транзакции)
        if (!Schema::hasColumn('users', 'partner_level')) {
            Schema::table('users', function (Blueprint $table) {
                $table->tinyInteger('partner_level')->nullable()
                    ->comment('1=Manager, 2=Partner (только для type=3)')
                    ->after('type');
            });
        }
        
        // 2. Добавляем индекс отдельно
        try {
            Schema::table('users', function (Blueprint $table) {
                $table->index(['type', 'partner_level'], 'idx_users_type_partner_level');
            });
        } catch (\Exception $e) {
            // Индекс уже существует, пропускаем
        }

        // 3. Обновляем partners - каждая колонка отдельно
        $partnersColumns = [
            'user_id' => fn($t) => $t->unsignedBigInteger('user_id')->nullable()
                ->comment('ID пользователя-партнёра из users')
                ->after('id'),
            'partner_level' => fn($t) => $t->tinyInteger('partner_level')->default(2)
                ->comment('1=Manager, 2=Partner')
                ->after('user_id'),
            'balance_aed' => fn($t) => $t->decimal('balance_aed', 10, 2)->default(0)
                ->comment('Баланс партнёра в дирхамах')
                ->after('partner_level'),
            'total_earned_aed' => fn($t) => $t->decimal('total_earned_aed', 10, 2)->default(0)
                ->comment('Всего заработано в дирхамах')
                ->after('balance_aed'),
            'total_withdrawn_aed' => fn($t) => $t->decimal('total_withdrawn_aed', 10, 2)->default(0)
                ->comment('Всего выведено в дирхамах')
                ->after('total_earned_aed'),
            'stripe_account_id' => fn($t) => $t->string('stripe_account_id')->nullable()
                ->comment('ID Stripe Connect аккаунта')
                ->after('total_withdrawn_aed'),
            'stripe_account_status' => fn($t) => $t->string('stripe_account_status', 50)->nullable()
                ->comment('Статус Stripe аккаунта')
                ->after('stripe_account_id'),
        ];
        
        foreach ($partnersColumns as $column => $definition) {
            if (!Schema::hasColumn('partners', $column)) {
                Schema::table('partners', function (Blueprint $table) use ($definition) {
                    $definition($table);
                });
            }
        }
        
        // 4. Добавляем внешний ключ отдельно
        try {
            if (Schema::hasColumn('partners', 'user_id')) {
                Schema::table('partners', function (Blueprint $table) {
                    $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
                });
            }
        } catch (\Exception $e) {
            // Внешний ключ уже существует, пропускаем
        }

        // 5. Обновляем partner_rewards - добавляем новые колонки
        try {
            if (!Schema::hasColumn('partner_rewards', 'amount_fils')) {
                Schema::table('partner_rewards', function (Blueprint $table) {
                    $table->bigInteger('amount_fils')->default(0)
                        ->comment('Сумма в филсах (1 AED = 100 fils)')
                        ->after('reward_amount');
                });
            }
        } catch (\Exception $e) {
            // Игнорируем ошибки, если колонка уже существует или таблица заблокирована
        }
        
        try {
            if (!Schema::hasColumn('partner_rewards', 'amount_aed')) {
                Schema::table('partner_rewards', function (Blueprint $table) {
                    $table->decimal('amount_aed', 10, 2)->storedAs('amount_fils / 100')
                        ->comment('Сумма в дирхамах')
                        ->after('amount_fils');
                });
            }
        } catch (\Exception $e) {
            // Игнорируем ошибки, если колонка уже существует или таблица заблокирована
        }

        // 6. Создаём partner_withdrawals
        try {
            if (!Schema::hasTable('partner_withdrawals')) {
                Schema::create('partner_withdrawals', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('partner_id')->comment('ID партнёра');
                $table->decimal('amount_aed', 10, 2)->comment('Сумма вывода в дирхамах');
                $table->bigInteger('amount_fils')->comment('Сумма в филсах');
                $table->string('method', 50)->comment('Метод вывода: stripe');
                $table->string('stripe_transfer_id')->nullable()->comment('ID трансфера в Stripe');
                $table->string('status', 50)->default('pending')
                    ->comment('pending, processing, completed, failed');
                $table->timestamp('requested_at')->useCurrent();
                $table->timestamp('processed_at')->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->text('failure_reason')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();
                
                $table->foreign('partner_id')->references('id')->on('partners')->onDelete('cascade');
                $table->index('partner_id');
                $table->index('status');
                $table->index('requested_at');
                });
            }
        } catch (\Exception $e) {
            // Игнорируем ошибки, если таблица уже существует
        }

        // 7. Обновляем manager_rewards - добавляем новые колонки
        try {
            if (!Schema::hasColumn('manager_rewards', 'amount_fils')) {
                Schema::table('manager_rewards', function (Blueprint $table) {
                    $table->bigInteger('amount_fils')->default(0)
                        ->comment('Сумма в филсах')
                        ->after('total_amount');
                });
            }
        } catch (\Exception $e) {
            // Игнорируем ошибки, если колонка уже существует или таблица заблокирована
        }
        
        try {
            if (!Schema::hasColumn('manager_rewards', 'amount_aed')) {
                Schema::table('manager_rewards', function (Blueprint $table) {
                    $table->decimal('amount_aed', 10, 2)->storedAs('amount_fils / 100')
                        ->comment('Сумма в дирхамах')
                        ->after('amount_fils');
                });
            }
        } catch (\Exception $e) {
            // Игнорируем ошибки, если колонка уже существует или таблица заблокирована
        }
    }

    public function down(): void
    {
        // Откат изменений
        if (Schema::hasIndex('users', 'idx_users_type_partner_level')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropIndex('idx_users_type_partner_level');
            });
        }
        
        if (Schema::hasColumn('users', 'partner_level')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('partner_level');
            });
        }

        // Удаляем внешний ключ
        try {
            Schema::table('partners', function (Blueprint $table) {
                $table->dropForeign(['user_id']);
            });
        } catch (\Exception $e) {
            // Внешний ключ не существует
        }

        // Удаляем колонки из partners
        $columnsToRemove = ['user_id', 'partner_level', 'balance_aed', 
            'total_earned_aed', 'total_withdrawn_aed',
            'stripe_account_id', 'stripe_account_status'];
        
        foreach ($columnsToRemove as $column) {
            if (Schema::hasColumn('partners', $column)) {
                Schema::table('partners', function (Blueprint $table) use ($column) {
                    $table->dropColumn($column);
                });
            }
        }

        // Удаляем таблицу withdrawals
        Schema::dropIfExists('partner_withdrawals');

        // Удаляем колонки из rewards
        if (Schema::hasColumn('partner_rewards', 'amount_aed')) {
            Schema::table('partner_rewards', function (Blueprint $table) {
                $table->dropColumn('amount_aed');
            });
        }
        
        if (Schema::hasColumn('partner_rewards', 'amount_fils')) {
            Schema::table('partner_rewards', function (Blueprint $table) {
                $table->dropColumn('amount_fils');
            });
        }

        if (Schema::hasColumn('manager_rewards', 'amount_aed')) {
            Schema::table('manager_rewards', function (Blueprint $table) {
                $table->dropColumn('amount_aed');
            });
        }
        
        if (Schema::hasColumn('manager_rewards', 'amount_fils')) {
            Schema::table('manager_rewards', function (Blueprint $table) {
                $table->dropColumn('amount_fils');
            });
        }
    }
};
