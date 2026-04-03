<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Partner;
use App\Models\User;
use App\Models\PartnerReward;
use App\Enums\Partner\Level;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class TestSubPartnersSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Находим менеджера
        $managerUser = User::where('email', 'manager@buildlify.com')->first();
        if (!$managerUser) {
            $this->command->error('Manager not found!');
            return;
        }

        $managerPartner = Partner::where('user_id', $managerUser->id)->first();
        if (!$managerPartner) {
            $this->command->error('Manager partner profile not found!');
            return;
        }

        // Проверяем структуру таблицы partners
        $this->command->info("Manager Partner ID: {$managerPartner->id}");
        $this->command->info("Manager Partner manager_id field: " . ($managerPartner->manager_id ?? 'NULL'));
        
        $this->command->info("Creating 20 sub-partners for manager: {$managerPartner->name}");

        $names = [
            'Sarah Johnson', 'Michael Chen', 'Emma Williams', 'James Brown',
            'Olivia Martinez', 'William Davis', 'Sophia Garcia', 'Robert Wilson',
            'Isabella Rodriguez', 'David Anderson', 'Mia Taylor', 'Joseph Thomas',
            'Charlotte Jackson', 'Daniel White', 'Amelia Harris', 'Matthew Martin',
            'Harper Thompson', 'Christopher Lee', 'Evelyn Walker', 'Andrew Hall'
        ];

        foreach ($names as $index => $name) {
            $email = strtolower(str_replace(' ', '.', $name)) . '@partner.com';
            $password = 'Partner123!';

            // Создаём пользователя
            $user = User::create([
                'name' => $name,
                'email' => $email,
                'phone' => '+971 5' . rand(0, 9) . ' ' . rand(100, 999) . ' ' . rand(1000, 9999),
                'password' => Hash::make($password),
                'type' => 3, // Partner
                'partner_level' => Level::Partner->value,
                'status' => 1,
                'verification_status' => 1,
            ]);

            // Создаём профиль партнёра
            $partner = Partner::create([
                'user_id' => $user->id,
                'partner_id' => Partner::generatePartnerId(),
                'name' => $name,
                'email' => $email,
                'phone' => $user->phone,
                'description' => 'Partner #' . ($index + 1) . ' - Managed by ' . $managerPartner->name,
                'manager_id' => null, // Будет обновлено после создания
                'partner_level' => Level::Partner->value,
                'reward_type' => Partner::REWARD_TYPE_PERCENTAGE,
                'reward_value' => 5.00,
                'min_payout' => 100.00,
                'is_active' => true,
                'auto_approve' => true,
                'balance_aed' => rand(0, 500),
                'total_earned_aed' => rand(100, 5000),
                'total_withdrawn_aed' => rand(0, 1000),
            ]);
            
            // Обновляем manager_id после создания
            $partner->manager_id = $managerPartner->id;
            $partner->save();

            // Половина партнёров с активностью в этом месяце
            if ($index < 10) {
                // Создаём награды за этот месяц
                $rewardsCount = rand(1, 5);
                for ($i = 0; $i < $rewardsCount; $i++) {
                    $amountFils = rand(500, 5000);
                    PartnerReward::create([
                        'partner_id' => $partner->id,
                        'user_id' => $user->id,
                        'reward_type' => 'top_up',
                        'base_amount' => rand(100, 1000),
                        'reward_rate' => 5.00,
                        'reward_amount' => rand(5, 50),
                        'amount_fils' => $amountFils,
                        // amount_aed is generated column
                        'status' => 'approved',
                        'approved_at' => now(),
                        'created_at' => now()->subDays(rand(1, 28)),
                    ]);
                }
                
                $this->command->info("✅ Created active partner: {$name} (with {$rewardsCount} rewards this month)");
            } else {
                // Партнёры без активности в этом месяце (но с активностью в прошлом)
                $amountFils = rand(500, 5000);
                PartnerReward::create([
                    'partner_id' => $partner->id,
                    'user_id' => $user->id,
                    'reward_type' => 'top_up',
                    'base_amount' => rand(100, 1000),
                    'reward_rate' => 5.00,
                    'reward_amount' => rand(5, 50),
                    'amount_fils' => $amountFils,
                    // amount_aed is generated column
                    'status' => 'approved',
                    'approved_at' => now()->subMonths(rand(1, 3)),
                    'created_at' => now()->subMonths(rand(1, 3)),
                ]);
                
                $this->command->info("⚪ Created inactive partner: {$name} (no activity this month)");
            }
        }

        $this->command->info("\n✅ Successfully created 20 sub-partners!");
        $this->command->info("   - 10 active this month");
        $this->command->info("   - 10 inactive this month");
    }
}

