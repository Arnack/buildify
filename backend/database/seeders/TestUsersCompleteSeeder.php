<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Partner;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use App\Enums\Users\Type;
use App\Enums\Users\Status;

class TestUsersCompleteSeeder extends Seeder
{
    /**
     * Создание полного набора тестовых пользователей:
     * - 1 Admin
     * - 5 Customers
     * - 1 Manager + 3 Partners под ним
     * - 15 Executors
     */
    public function run(): void
    {
        $this->command->info('╔════════════════════════════════════════════════════════════╗');
        $this->command->info('║         СОЗДАНИЕ ТЕСТОВЫХ ПОЛЬЗОВАТЕЛЕЙ                    ║');
        $this->command->info('╚════════════════════════════════════════════════════════════╝');
        $this->command->info('');

        // ============================================================
        // 1. ADMIN
        // ============================================================
        $this->command->info('👑 СОЗДАНИЕ АДМИНИСТРАТОРА...');
        $this->command->info('────────────────────────────────────────────────────────────');

        $admin = User::firstOrCreate(
            ['email' => 'admin@buildlify.com'],
            [
                'name' => 'Admin',
                'password' => Hash::make('admin123'),
                'phone' => '+971501111111',
                'type' => Type::Admin->value,
                'status' => Status::Active->value,
                'email_verified_at' => now(),
            ]
        );

        $this->command->info("  ✅ Admin: admin@buildlify.com / admin123");
        $this->command->info('');

        // ============================================================
        // 2. CUSTOMERS (ЗАКАЗЧИКИ)
        // ============================================================
        $this->command->info('👤 СОЗДАНИЕ ЗАКАЗЧИКОВ...');
        $this->command->info('────────────────────────────────────────────────────────────');

        $customerNames = ['John Smith', 'Sarah Johnson', 'Michael Brown', 'Emma Wilson', 'David Lee'];
        $customersCreated = 0;

        foreach ($customerNames as $index => $name) {
            $num = $index + 1;
            User::firstOrCreate(
                ['email' => "customer{$num}@test.com"],
                [
                    'name' => $name,
                    'password' => Hash::make('password123'),
                    'phone' => '+97150222' . str_pad($num, 4, '0', STR_PAD_LEFT),
                    'type' => Type::Customer->value,
                    'status' => Status::Active->value,
                    'email_verified_at' => now(),
                ]
            );
            $customersCreated++;
            $this->command->info("  ✅ Customer #{$num}: {$name} (customer{$num}@test.com)");
        }

        $this->command->info("\n  ✨ Создано заказчиков: {$customersCreated}");
        $this->command->info('  🔑 Password для всех: password123');
        $this->command->info('');

        // ============================================================
        // 3. MANAGER + PARTNERS
        // ============================================================
        $this->command->info('💼 СОЗДАНИЕ МЕНЕДЖЕРА И ПАРТНЁРОВ...');
        $this->command->info('────────────────────────────────────────────────────────────');

        // Создаём менеджера
        $managerUser = User::firstOrCreate(
            ['email' => 'manager@test.com'],
            [
                'name' => 'Alex Manager',
                'password' => Hash::make('password123'),
                'phone' => '+971503000001',
                'type' => Type::Partner->value, // 3
                'status' => Status::Active->value,
                'email_verified_at' => now(),
            ]
        );

        // Создаём запись в partners для менеджера
        $manager = Partner::firstOrCreate(
            ['user_id' => $managerUser->id],
            [
                'name' => $managerUser->name,
                'email' => $managerUser->email,
                'phone' => $managerUser->phone,
                'partner_id' => 'MGR' . strtoupper(substr(md5($managerUser->email), 0, 8)),
                'partner_level' => 1, // Manager
                'reward_type' => 'percentage',
                'reward_value' => 10.00,
                'min_payout' => 100.00,
                'total_referrals' => 0,
                'active_referrals' => 0,
                'balance_aed' => 0,
                'total_earned_aed' => 0,
                'total_withdrawn_aed' => 0,
                'total_partners_revenue_fils' => 0,
                'stripe_account_id' => null,
            ]
        );

        $this->command->info("  ✅ Manager: {$manager->name} ({$manager->email})");
        $this->command->info("     Partner ID: {$manager->partner_id}");
        $this->command->info("     Level: Manager (Level 1)");
        $this->command->info('');

        // Создаём 3 партнёров под менеджером
        $partnerNames = ['James Partner', 'Lisa Partner', 'Robert Partner'];
        $partnersCreated = 0;

        foreach ($partnerNames as $index => $name) {
            $num = $index + 1;
            
            $partnerUser = User::firstOrCreate(
                ['email' => "partner{$num}@test.com"],
                [
                    'name' => $name,
                    'password' => Hash::make('password123'),
                    'phone' => '+97150300000' . ($num + 1),
                    'type' => Type::Partner->value, // 3
                    'status' => Status::Active->value,
                    'email_verified_at' => now(),
                    'partner_id' => $manager->partner_id, // Привязываем к менеджеру
                ]
            );

            Partner::firstOrCreate(
                ['user_id' => $partnerUser->id],
                [
                    'name' => $partnerUser->name,
                    'email' => $partnerUser->email,
                    'phone' => $partnerUser->phone,
                    'partner_id' => 'PTR' . strtoupper(substr(md5($partnerUser->email), 0, 8)),
                    'manager_id' => $manager->id, // Родитель - менеджер
                    'partner_level' => 2, // Partner
                    'reward_type' => 'percentage',
                    'reward_value' => 5.00,
                    'min_payout' => 100.00,
                    'total_referrals' => 0,
                    'active_referrals' => 0,
                    'balance_aed' => 0,
                    'total_earned_aed' => 0,
                    'total_withdrawn_aed' => 0,
                    'total_partners_revenue_fils' => 0,
                    'stripe_account_id' => null,
                ]
            );

            $partnersCreated++;
            $this->command->info("  ✅ Partner #{$num}: {$name} (partner{$num}@test.com)");
        }

        $this->command->info("\n  ✨ Создано партнёров: {$partnersCreated} (под менеджером {$manager->name})");
        $this->command->info('');

        // ============================================================
        // 4. EXECUTORS (ИСПОЛНИТЕЛИ)
        // ============================================================
        $this->command->info('🔨 СОЗДАНИЕ ИСПОЛНИТЕЛЕЙ...');
        $this->command->info('────────────────────────────────────────────────────────────');

        $executorNames = [
            'Ahmed Hassan', 'Mohammed Ali', 'Fatima Ahmed', 'Omar Khalid', 'Amira Said',
            'Hassan Ibrahim', 'Layla Mansoor', 'Youssef Karim', 'Nadia Saleh', 'Tariq Nasser',
            'Zainab Mahmoud', 'Khaled Rahman', 'Samira Hussain', 'Ibrahim Rashid', 'Maryam Farid'
        ];
        $executorsCreated = 0;

        foreach ($executorNames as $index => $name) {
            $num = $index + 1;
            
            // Некоторых исполнителей привязываем к партнёрам
            $referralCode = null;
            if ($num <= 9) {
                // Первые 9 - рефералы партнёров (по 3 на каждого)
                $partnerIndex = (int)(($num - 1) / 3) + 1;
                $partnerUser = User::where('email', "partner{$partnerIndex}@test.com")->first();
                if ($partnerUser) {
                    $partner = Partner::where('user_id', $partnerUser->id)->first();
                    if ($partner) {
                        $referralCode = $partner->partner_id;
                    }
                }
            }

            User::firstOrCreate(
                ['email' => "executor{$num}@test.com"],
                [
                    'name' => $name,
                    'password' => Hash::make('password123'),
                    'phone' => '+97150400' . str_pad($num, 4, '0', STR_PAD_LEFT),
                    'type' => Type::Executor->value, // 0
                    'status' => Status::Active->value,
                    'email_verified_at' => now(),
                    'partner_id' => $referralCode,
                    'referred_at' => $referralCode ? now() : null,
                ]
            );

            $executorsCreated++;
            $referralInfo = $referralCode ? " (реферал: {$referralCode})" : '';
            $this->command->info("  ✅ Executor #{$num}: {$name} (executor{$num}@test.com){$referralInfo}");
        }

        $this->command->info("\n  ✨ Создано исполнителей: {$executorsCreated}");
        $this->command->info('  🔑 Password для всех: password123');
        $this->command->info('');

        // ============================================================
        // ИТОГОВАЯ СТАТИСТИКА
        // ============================================================
        $this->command->info('╔════════════════════════════════════════════════════════════╗');
        $this->command->info('║                  ИТОГОВАЯ СТАТИСТИКА                       ║');
        $this->command->info('╚════════════════════════════════════════════════════════════╝');
        $this->command->info('');
        $this->command->info("  👑 Админов: " . User::where('type', Type::Admin->value)->count());
        $this->command->info("  👤 Заказчиков: " . User::where('type', Type::Customer->value)->count());
        $this->command->info("  💼 Партнёров/Менеджеров: " . User::where('type', Type::Partner->value)->count());
        $this->command->info("  🔨 Исполнителей: " . User::where('type', Type::Executor->value)->count());
        $this->command->info("  ═══════════════════════════════════");
        $this->command->info("  📊 ВСЕГО: " . User::count());
        $this->command->info('');
        $this->command->info("  💼 Записей в partners: " . Partner::count());
        $this->command->info('');
        $this->command->info('✅ Все тестовые пользователи созданы!');
        $this->command->info('');
        $this->command->info('🔐 УЧЕТНЫЕ ДАННЫЕ:');
        $this->command->info('   Admin: admin@buildlify.com / admin123');
        $this->command->info('   Customers: customer1-5@test.com / password123');
        $this->command->info('   Manager: manager@test.com / password123');
        $this->command->info('   Partners: partner1-3@test.com / password123');
        $this->command->info('   Executors: executor1-15@test.com / password123');
        $this->command->info('');
    }
}

