<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Partner;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class TestManagerReferralsSeeder extends Seeder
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

        $this->command->info("Creating 20 referrals (executors) for manager: {$managerPartner->name}");

        $names = [
            'Ahmed Al-Rashid', 'Mohammed Hassan', 'Fatima Ali', 'Omar Khalil',
            'Aisha Rahman', 'Yusuf Mansoor', 'Layla Nasser', 'Khalid Saeed',
            'Mariam Jabbar', 'Hassan Mahmoud', 'Noor Abdullah', 'Ali Hamdan',
            'Sara Yousef', 'Ibrahim Tariq', 'Huda Karim', 'Rashid Farouk',
            'Amina Saleh', 'Mustafa Zayed', 'Zahra Bakr', 'Bilal Aziz'
        ];

        foreach ($names as $index => $name) {
            $email = strtolower(str_replace([' ', '-'], ['.', ''], $name)) . '@executor.com';
            $phone = '+971 5' . rand(0, 9) . ' ' . rand(100, 999) . ' ' . rand(1000, 9999);

            // Создаём исполнителя (type = 0)
            $executor = User::create([
                'name' => $name,
                'email' => $email,
                'phone' => $phone,
                'password' => Hash::make('Executor123!'),
                'type' => 0, // Executor
                'status' => 1,
                'verification_status' => 1,
                'partner_id' => $managerPartner->partner_id, // Привязываем к менеджеру
                'created_at' => now()->subDays(rand(1, 90)),
            ]);

            // Половина рефералов с активностью в последние 30 дней
            if ($index < 10) {
                // Обновляем created_at для активных (недавно зарегистрированные)
                $executor->created_at = now()->subDays(rand(1, 29));
                $executor->save();
                
                $this->command->info("✅ Created active referral: {$name} (registered in last 30 days)");
            } else {
                $this->command->info("⚪ Created inactive referral: {$name} (registered 30+ days ago)");
            }
        }

        // Обновляем счётчики партнёра
        $totalReferrals = User::where('partner_id', $managerPartner->partner_id)->count();
        $activeReferrals = User::where('partner_id', $managerPartner->partner_id)
            ->where('created_at', '>=', now()->subDays(30))
            ->count();

        $managerPartner->total_referrals = $totalReferrals;
        $managerPartner->active_referrals = $activeReferrals;
        $managerPartner->save();

        $this->command->info("\n✅ Successfully created 20 referrals!");
        $this->command->info("   - 10 active (last 30 days)");
        $this->command->info("   - 10 inactive (30+ days ago)");
        $this->command->info("\n📊 Manager stats updated:");
        $this->command->info("   - Total referrals: {$totalReferrals}");
        $this->command->info("   - Active referrals: {$activeReferrals}");
    }
}

