<?php

namespace Database\Seeders;

use App\Models\Manager;
use App\Models\Partner;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class PartnerProgramSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('🚀 Creating test managers and partners...');

        // Создаём пользователей для привязки к менеджерам
        $manager1User = User::firstOrCreate(
            ['email' => 'manager1@buildlify.ae'],
            [
                'name' => 'Светлана Управляющая',
                'email' => 'manager1@buildlify.ae',
                'password' => Hash::make('Manager123!'),
                'type' => 0, // Executor (можно использовать для выплат)
                'phone' => '+971501234570',
                'status' => 0,
                'email_verified_at' => now(),
            ]
        );

        $manager2User = User::firstOrCreate(
            ['email' => 'manager2@buildlify.ae'],
            [
                'name' => 'Дмитрий Менеджер',
                'email' => 'manager2@buildlify.ae',
                'password' => Hash::make('Manager123!'),
                'type' => 0,
                'phone' => '+971501234571',
                'status' => 0,
                'email_verified_at' => now(),
            ]
        );

        // Создаём менеджеров
        $manager1 = Manager::firstOrCreate(
            ['email' => 'manager1@buildlify.ae'],
            [
                'name' => 'Светлана Управляющая',
                'email' => 'manager1@buildlify.ae',
                'phone' => '+971501234570',
                'description' => 'Senior Partner Manager - Dubai Region',
                'user_id' => $manager1User->id,
                'base_commission' => 10.00,
                'tier2_threshold' => 40000.00,
                'tier2_commission' => 15.00,
                'tier3_threshold' => 120000.00,
                'tier3_commission' => 20.00,
                'activity_bonus' => 5.00,
                'activity_threshold' => 70.00,
                'is_active' => true,
            ]
        );

        $manager2 = Manager::firstOrCreate(
            ['email' => 'manager2@buildlify.ae'],
            [
                'name' => 'Дмитрий Менеджер',
                'email' => 'manager2@buildlify.ae',
                'phone' => '+971501234571',
                'description' => 'Partner Manager - Abu Dhabi Region',
                'user_id' => $manager2User->id,
                'base_commission' => 10.00,
                'tier2_threshold' => 40000.00,
                'tier2_commission' => 15.00,
                'tier3_threshold' => 120000.00,
                'tier3_commission' => 20.00,
                'activity_bonus' => 5.00,
                'activity_threshold' => 70.00,
                'is_active' => true,
            ]
        );

        $this->command->info('✅ Created 2 managers');

        // Создаём пользователей-исполнителей для привязки к партнёрам (для выплат)
        $executor1 = User::firstOrCreate(
            ['email' => 'partner.executor1@test.com'],
            [
                'name' => 'Иван Партнёр',
                'email' => 'partner.executor1@test.com',
                'password' => Hash::make('Test123!'),
                'type' => 0, // Executor
                'phone' => '+971501234572',
                'status' => 0,
                'email_verified_at' => now(),
            ]
        );

        $executor2 = User::firstOrCreate(
            ['email' => 'partner.executor2@test.com'],
            [
                'name' => 'Мария Агентство',
                'email' => 'partner.executor2@test.com',
                'password' => Hash::make('Test123!'),
                'type' => 0,
                'phone' => '+971501234573',
                'status' => 0,
                'email_verified_at' => now(),
            ]
        );

        // Создаём партнёров
        $partner1 = Partner::firstOrCreate(
            ['email' => 'partner1@buildlify.ae'],
            [
                'partner_id' => 'PTEST001',
                'name' => 'Pro Design Agency',
                'email' => 'partner1@buildlify.ae',
                'phone' => '+971501234574',
                'description' => 'Professional design and construction agency with 500+ clients',
                'manager_id' => $manager1->id,
                'user_id' => $executor1->id,
                'reward_type' => Partner::REWARD_TYPE_PERCENTAGE,
                'reward_value' => 10.00, // 10%
                'min_payout' => 500.00,
                'auto_approve' => false,
                'is_active' => true,
                'source' => 'direct',
                // Симулируем активность
                'total_referrals' => 25,
                'active_referrals' => 18,
                'total_earnings' => 12500.00,
                'paid_earnings' => 8000.00,
                'pending_earnings' => 4500.00,
                'last_activity_at' => now()->subDays(2),
            ]
        );

        $partner2 = Partner::firstOrCreate(
            ['email' => 'partner2@buildlify.ae'],
            [
                'partner_id' => 'PTEST002',
                'name' => 'BuildMaster Services',
                'email' => 'partner2@buildlify.ae',
                'phone' => '+971501234575',
                'description' => 'Premium construction services provider',
                'manager_id' => $manager1->id,
                'user_id' => $executor2->id,
                'reward_type' => Partner::REWARD_TYPE_PERCENTAGE,
                'reward_value' => 8.00, // 8%
                'min_payout' => 300.00,
                'auto_approve' => true,
                'is_active' => true,
                'source' => 'website',
                // Симулируем активность
                'total_referrals' => 15,
                'active_referrals' => 12,
                'total_earnings' => 6800.00,
                'paid_earnings' => 5000.00,
                'pending_earnings' => 1800.00,
                'last_activity_at' => now()->subDays(5),
            ]
        );

        $partner3 = Partner::firstOrCreate(
            ['email' => 'partner3@buildlify.ae'],
            [
                'partner_id' => 'PTEST003',
                'name' => 'Luxury Interiors Dubai',
                'email' => 'partner3@buildlify.ae',
                'phone' => '+971501234576',
                'description' => 'High-end interior design studio',
                'manager_id' => $manager2->id,
                'user_id' => null, // Без привязки к пользователю
                'reward_type' => Partner::REWARD_TYPE_FIXED,
                'reward_value' => 100.00, // 100 AED per referral
                'min_payout' => 1000.00,
                'auto_approve' => false,
                'is_active' => true,
                'source' => 'referral',
                // Симулируем активность
                'total_referrals' => 42,
                'active_referrals' => 35,
                'total_earnings' => 4200.00,
                'paid_earnings' => 3000.00,
                'pending_earnings' => 1200.00,
                'last_activity_at' => now()->subHours(3),
            ]
        );

        $partner4 = Partner::firstOrCreate(
            ['email' => 'partner4@buildlify.ae'],
            [
                'partner_id' => 'PTEST004',
                'name' => 'QuickFix Maintenance',
                'email' => 'partner4@buildlify.ae',
                'phone' => '+971501234577',
                'description' => 'Fast maintenance and repair services',
                'manager_id' => $manager2->id,
                'user_id' => null,
                'reward_type' => Partner::REWARD_TYPE_PERCENTAGE,
                'reward_value' => 5.00, // 5%
                'min_payout' => 100.00,
                'auto_approve' => true,
                'is_active' => true,
                'source' => 'website',
                // Симулируем активность
                'total_referrals' => 8,
                'active_referrals' => 5,
                'total_earnings' => 2400.00,
                'paid_earnings' => 2000.00,
                'pending_earnings' => 400.00,
                'last_activity_at' => now()->subDays(1),
            ]
        );

        $partner5 = Partner::firstOrCreate(
            ['email' => 'partner5@buildlify.ae'],
            [
                'partner_id' => 'PTEST005',
                'name' => 'TestInactive Partner',
                'email' => 'partner5@buildlify.ae',
                'phone' => '+971501234578',
                'description' => 'Inactive partner for testing',
                'manager_id' => null, // Без менеджера
                'user_id' => null,
                'reward_type' => Partner::REWARD_TYPE_PERCENTAGE,
                'reward_value' => 5.00,
                'min_payout' => 100.00,
                'auto_approve' => false,
                'is_active' => false, // Неактивный!
                'source' => 'direct',
                // Без активности
                'total_referrals' => 0,
                'active_referrals' => 0,
                'total_earnings' => 0.00,
                'paid_earnings' => 0.00,
                'pending_earnings' => 0.00,
                'last_activity_at' => null,
            ]
        );

        $this->command->info('✅ Created 5 partners (4 active, 1 inactive)');

        // Обновляем статистику менеджеров
        $manager1->updateStats();
        $manager2->updateStats();

        $this->command->info('✅ Updated managers statistics');

        // Выводим информацию о созданных данных
        $this->command->info('');
        $this->command->info('📊 Created test data:');
        $this->command->info('');
        $this->command->info('👨‍💼 Managers:');
        $this->command->info('  • Светлана Управляющая (manager1@buildlify.ae) - Password: Manager123!');
        $this->command->info('    Partners: ' . $manager1->total_partners . ' | Earnings: ' . number_format($manager1->total_partners_earnings, 2) . ' AED');
        $this->command->info('  • Дмитрий Менеджер (manager2@buildlify.ae) - Password: Manager123!');
        $this->command->info('    Partners: ' . $manager2->total_partners . ' | Earnings: ' . number_format($manager2->total_partners_earnings, 2) . ' AED');
        $this->command->info('');
        $this->command->info('🤝 Partners:');
        $this->command->info('  • PTEST001: Pro Design Agency - 10% | 25 referrals | 12,500 AED earned');
        $this->command->info('  • PTEST002: BuildMaster Services - 8% | 15 referrals | 6,800 AED earned');
        $this->command->info('  • PTEST003: Luxury Interiors Dubai - 100 AED fixed | 42 referrals | 4,200 AED earned');
        $this->command->info('  • PTEST004: QuickFix Maintenance - 5% | 8 referrals | 2,400 AED earned');
        $this->command->info('  • PTEST005: TestInactive Partner - INACTIVE');
        $this->command->info('');
        $this->command->info('🔗 Referral Links:');
        $this->command->info('  • https://buildlify.ae/ref/PTEST001');
        $this->command->info('  • https://buildlify.ae/ref/PTEST002');
        $this->command->info('  • https://buildlify.ae/ref/PTEST003');
        $this->command->info('  • https://buildlify.ae/ref/PTEST004');
        $this->command->info('');
    }
}

