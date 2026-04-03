<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Partner;
use App\Models\PartnerReward;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use App\Enums\Users\Type;
use App\Enums\Users\Status;
use Carbon\Carbon;

class CompleteDataSeeder extends Seeder
{
    /**
     * Создание полного набора данных для тестирования:
     * - История платежей для исполнителей за последние 3 месяца
     * - Доходы партнёров за разные периоды
     * - Медиатор
     */
    public function run(): void
    {
        $this->command->info('╔════════════════════════════════════════════════════════════╗');
        $this->command->info('║      СОЗДАНИЕ ПОЛНЫХ ТЕСТОВЫХ ДАННЫХ                       ║');
        $this->command->info('╚════════════════════════════════════════════════════════════╝');
        $this->command->info('');

        // ============================================================
        // 1. МЕДИАТОР
        // ============================================================
        $this->command->info('🤝 СОЗДАНИЕ МЕДИАТОРА...');
        $this->command->info('────────────────────────────────────────────────────────────');

        // Проверяем есть ли уже медиатор
        $mediatorExists = User::where('type', Type::Customer->value)
            ->where('email', 'LIKE', '%mediator%')
            ->exists();

        if (!$mediatorExists) {
            $mediator = User::create([
                'name' => 'Maria Mediator',
                'email' => 'mediator@buildlify.com',
                'password' => Hash::make('password123'),
                'phone' => '+971505555555',
                'type' => Type::Customer->value, // Медиатор - это тип Customer с особыми правами
                'status' => Status::Active->value,
                'email_verified_at' => now(),
            ]);

            $this->command->info("  ✅ Медиатор создан: {$mediator->name} ({$mediator->email})");
            $this->command->info('  🔑 Password: password123');
        } else {
            $this->command->info("  ⚠️  Медиатор уже существует, пропускаем");
        }
        $this->command->info('');

        // ============================================================
        // 2. ИСТОРИЯ ПЛАТЕЖЕЙ ДЛЯ ИСПОЛНИТЕЛЕЙ
        // ============================================================
        $this->command->info('💰 СОЗДАНИЕ ИСТОРИИ ПЛАТЕЖЕЙ ДЛЯ ИСПОЛНИТЕЛЕЙ...');
        $this->command->info('────────────────────────────────────────────────────────────');

        $executors = User::where('type', Type::Executor->value)->limit(10)->get();
        
        if ($executors->isEmpty()) {
            $this->command->error('  ❌ Исполнители не найдены! Запустите сначала TestUsersCompleteSeeder');
            return;
        }

        $transactionsCreated = 0;
        $months = [
            now()->subMonths(2), // 2 месяца назад
            now()->subMonth(),   // Прошлый месяц
            now(),               // Текущий месяц
        ];

        foreach ($executors as $executor) {
            foreach ($months as $monthIndex => $month) {
                // Случайное количество пополнений в месяц (от 2 до 5)
                $topUpsCount = rand(2, 5);
                
                for ($i = 0; $i < $topUpsCount; $i++) {
                    $amount = rand(5000, 50000); // От 50 до 500 AED (в копейках/филсах * 100)
                    $daysOffset = rand(0, 28);
                    
                    WalletTransaction::create([
                        'user_id' => $executor->id,
                        'type' => 'top_up',
                        'amount' => $amount,
                        'balance_before' => 0,
                        'balance_after' => $amount,
                        'currency' => 'AED',
                        'meta' => json_encode(['note' => 'Пополнение счёта']),
                        'created_at' => $month->copy()->addDays($daysOffset),
                        'updated_at' => $month->copy()->addDays($daysOffset),
                    ]);
                    
                    $transactionsCreated++;
                }
            }
        }

        // Пересчитываем балансы
        foreach ($executors as $executor) {
            $totalTopUps = WalletTransaction::where('user_id', $executor->id)
                ->where('type', 'top_up')
                ->sum('amount');
            
            // amount и wallet_balance оба в копейках/филсах (bigint)
            $executor->update(['wallet_balance' => $totalTopUps]);
        }

        $this->command->info("  ✅ Создано транзакций: {$transactionsCreated}");
        $this->command->info("  📊 Исполнителей с историей: {$executors->count()}");
        $this->command->info('');

        // ============================================================
        // 3. ДОХОДЫ ПАРТНЁРОВ ЗА РАЗНЫЕ ПЕРИОДЫ
        // ============================================================
        $this->command->info('💼 СОЗДАНИЕ ДОХОДОВ ДЛЯ ПАРТНЁРОВ...');
        $this->command->info('────────────────────────────────────────────────────────────');

        $partners = Partner::where('partner_level', 2)->get(); // Только партнёры (не менеджеры)
        
        if ($partners->isEmpty()) {
            $this->command->error('  ❌ Партнёры не найдены! Запустите сначала TestUsersCompleteSeeder');
            return;
        }

        $rewardsCreated = 0;

        foreach ($partners as $partner) {
            // Находим рефералов этого партнёра
            $referrals = User::where('partner_id', $partner->partner_id)
                ->where('type', Type::Executor->value)
                ->get();

            if ($referrals->isEmpty()) {
                $this->command->info("  ⚠️  У партнёра {$partner->name} нет рефералов");
                continue;
            }

            $this->command->info("  📊 Партнёр: {$partner->name} ({$referrals->count()} рефералов)");

            // Создаём награды за последние 3 месяца
            foreach ($months as $monthIndex => $month) {
                foreach ($referrals as $referral) {
                    // Случайное количество наград в месяц (от 1 до 4)
                    $rewardsCount = rand(1, 4);
                    
                    for ($i = 0; $i < $rewardsCount; $i++) {
                        $purchaseAmount = rand(100, 1000); // Сумма покупки реферала
                        $rewardPercent = 0.05; // 5% для партнёра
                        $rewardAmount = $purchaseAmount * $rewardPercent;
                        $daysOffset = rand(0, 28);
                        $createdAt = $month->copy()->addDays($daysOffset);

                        PartnerReward::create([
                            'partner_id' => $partner->id,
                            'user_id' => $referral->id,
                            'order_id' => null,
                            'reward_type' => 'top_up',
                            'base_amount' => $purchaseAmount,
                            'reward_rate' => $rewardPercent,
                            'reward_amount' => $rewardAmount,
                            'amount_fils' => $purchaseAmount * 100, // Храним в филсах
                            // amount_aed - generated column, не нужно вставлять
                            'status' => 'approved',
                            'approved_at' => $createdAt,
                            'notes' => "Вознаграждение за пополнение реферала {$referral->name}",
                            'created_at' => $createdAt,
                            'updated_at' => $createdAt,
                        ]);

                        $rewardsCreated++;
                    }
                }
            }

            // Пересчитываем итоговые суммы для партнёра
            $totalRewards = PartnerReward::where('partner_id', $partner->id)
                ->where('status', 'approved')
                ->sum('reward_amount');

            $partner->update([
                'total_earned_aed' => $totalRewards,
                'balance_aed' => $totalRewards, // Предполагаем что ничего не выводили
                'total_referrals' => $referrals->count(),
                'active_referrals' => $referrals->count(),
            ]);

            $this->command->info("     Наград создано: " . PartnerReward::where('partner_id', $partner->id)->count());
            $this->command->info("     Общий доход: " . number_format($totalRewards, 2) . " AED");
        }

        $this->command->info('');
        $this->command->info("  ✨ Всего наград создано: {$rewardsCreated}");
        $this->command->info('');

        // ============================================================
        // 4. ДОХОДЫ МЕНЕДЖЕРА ОТ ПАРТНЁРОВ
        // ============================================================
        $this->command->info('👑 СОЗДАНИЕ ДОХОДОВ ДЛЯ МЕНЕДЖЕРА...');
        $this->command->info('────────────────────────────────────────────────────────────');

        $manager = Partner::where('partner_level', 1)->first();
        
        if (!$manager) {
            $this->command->error('  ❌ Менеджер не найден!');
        } else {
            $managerRewardsCreated = 0;
            $subPartners = Partner::where('manager_id', $manager->id)->get();

            $this->command->info("  📊 Менеджер: {$manager->name}");
            $this->command->info("  👥 Партнёров под менеджером: {$subPartners->count()}");

            // Создаём награды менеджера (10% от доходов партнёров)
            foreach ($subPartners as $subPartner) {
                $partnerRewards = PartnerReward::where('partner_id', $subPartner->id)
                    ->where('status', 'approved')
                    ->get();

                foreach ($partnerRewards as $partnerReward) {
                    $managerCommission = $partnerReward->base_amount * 0.10; // 10% для менеджера
                    
                    PartnerReward::create([
                        'partner_id' => $manager->id,
                        'user_id' => $partnerReward->user_id,
                        'order_id' => null,
                        'reward_type' => 'commission',
                        'base_amount' => $partnerReward->base_amount,
                        'reward_rate' => 0.10,
                        'reward_amount' => $managerCommission,
                        'amount_fils' => $partnerReward->amount_fils, // Та же сумма покупки
                        // amount_aed - generated column, не нужно вставлять
                        'status' => 'approved',
                        'approved_at' => $partnerReward->created_at,
                        'notes' => "Комиссия менеджера от партнёра {$subPartner->name}",
                        'created_at' => $partnerReward->created_at,
                        'updated_at' => $partnerReward->updated_at,
                    ]);

                    $managerRewardsCreated++;
                }
            }

            // Пересчитываем итоговые суммы для менеджера
            $totalManagerRewards = PartnerReward::where('partner_id', $manager->id)
                ->where('status', 'approved')
                ->sum('reward_amount');

            $totalPartnersRevenue = PartnerReward::whereIn('partner_id', $subPartners->pluck('id'))
                ->where('status', 'approved')
                ->sum('amount_fils');

            $manager->update([
                'total_earned_aed' => $totalManagerRewards,
                'balance_aed' => $totalManagerRewards,
                'total_partners_revenue_fils' => $totalPartnersRevenue,
            ]);

            $this->command->info("  ✨ Наград менеджера создано: {$managerRewardsCreated}");
            $this->command->info("  💰 Общий доход менеджера: " . number_format($totalManagerRewards, 2) . " AED");
            $this->command->info("  📈 Доход партнёров: " . number_format($totalPartnersRevenue / 100, 2) . " AED");
        }

        $this->command->info('');

        // ============================================================
        // ИТОГОВАЯ СТАТИСТИКА
        // ============================================================
        $this->command->info('╔════════════════════════════════════════════════════════════╗');
        $this->command->info('║                  ИТОГОВАЯ СТАТИСТИКА                       ║');
        $this->command->info('╚════════════════════════════════════════════════════════════╝');
        $this->command->info('');
        $this->command->info("  💰 Wallet Transactions: " . WalletTransaction::count());
        $this->command->info("  🎁 Partner Rewards: " . PartnerReward::count());
        $this->command->info('');
        
        // Статистика по месяцам
        $this->command->info('  📊 СТАТИСТИКА ПО МЕСЯЦАМ:');
        foreach ($months as $index => $month) {
            $monthName = $month->format('F Y');
            $transactionsInMonth = WalletTransaction::whereYear('created_at', $month->year)
                ->whereMonth('created_at', $month->month)
                ->count();
            $rewardsInMonth = PartnerReward::whereYear('created_at', $month->year)
                ->whereMonth('created_at', $month->month)
                ->count();
            
            $this->command->info("     {$monthName}:");
            $this->command->info("       Transactions: {$transactionsInMonth}");
            $this->command->info("       Rewards: {$rewardsInMonth}");
        }
        
        $this->command->info('');
        $this->command->info('✅ Все тестовые данные созданы успешно!');
        $this->command->info('');
        $this->command->info('🎯 ТЕПЕРЬ МОЖНО ТЕСТИРОВАТЬ:');
        $this->command->info('   - Партнёрские кабинеты с реальной статистикой');
        $this->command->info('   - Историю транзакций исполнителей');
        $this->command->info('   - Доходы партнёров за разные периоды');
        $this->command->info('   - Комиссии менеджера');
        $this->command->info('');
    }
}

