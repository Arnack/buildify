<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CheckDatabase extends Command
{
    protected $signature = 'db:check';
    protected $description = 'Check database tables and records';

    public function handle()
    {
        $this->info('=== Database Statistics ===');
        $this->info('');

        $tables = [
            'users' => 'Пользователи',
            'tariffs' => 'Тарифы',
            'work_directions' => 'Направления работ',
            'work_types' => 'Типы работ',
            'orders' => 'Заказы',
            'order_responses' => 'Отклики на заказы',
            'banners' => 'Баннеры',
            'welcome_screen_settings' => 'Настройки Welcome Screen',
            'complaints' => 'Жалобы',
            'customer_reviews' => 'Отзывы заказчиков',
            'executor_reviews' => 'Отзывы исполнителей',
            'housing_options' => 'Опции жилья',
            'referral_codes' => 'Реферальные коды',
            'referral_settings' => 'Настройки рефералки',
            'wallet_transactions' => 'Транзакции кошелька',
            'admin_notifications' => 'Уведомления админа',
            'scheduled_notifications' => 'Запланированные уведомления',
            'partners' => 'Партнеры',
            'mediator_deals' => 'Сделки посредников',
        ];

        foreach ($tables as $table => $label) {
            try {
                $count = DB::table($table)->count();
                $icon = $count > 0 ? '✅' : '⚪';
                $this->line("{$icon} {$label} ({$table}): {$count}");
            } catch (\Exception $e) {
                $this->error("❌ {$label} ({$table}): Ошибка - {$e->getMessage()}");
            }
        }

        $this->info('');
        $this->info('=== Итого ===');
        $totalUsers = DB::table('users')->count();
        $totalOrders = DB::table('orders')->count();
        $totalTariffs = DB::table('tariffs')->count();
        
        $this->info("👥 Всего пользователей: {$totalUsers}");
        $this->info("📦 Всего заказов: {$totalOrders}");
        $this->info("💳 Всего тарифов: {$totalTariffs}");
    }
}

