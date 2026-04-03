<?php

namespace App\Console\Commands;

use App\Models\PartnerReward;
use Illuminate\Console\Command;

class SyncPartnerRewardsFils extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'partner:sync-reward-fils {--dry-run : Показать несоответствия без изменения данных}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Синхронизация amount_fils на основе reward_amount для старых записей в partner_rewards';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🔍 Проверка несоответствий в partner_rewards...');
        $this->newLine();
        
        // Найти записи где amount_fils = 0, но reward_amount > 0
        $mismatched = PartnerReward::where('amount_fils', 0)
            ->where('reward_amount', '>', 0)
            ->get();
        
        if ($mismatched->isEmpty()) {
            $this->info('✅ Несоответствий не найдено! Все данные синхронизированы.');
            return 0;
        }
        
        $this->warn("⚠️  Найдено {$mismatched->count()} записей с несоответствием:");
        $this->newLine();
        
        // Показать примеры
        $this->table(
            ['ID', 'reward_amount', 'amount_fils', 'Должно быть (fils)', 'Разница AED'],
            $mismatched->take(10)->map(function ($reward) {
                $shouldBe = (int)($reward->reward_amount * 100);
                $diff = $reward->reward_amount - ($reward->amount_fils / 100);
                return [
                    $reward->id,
                    number_format($reward->reward_amount, 2) . ' AED',
                    $reward->amount_fils,
                    $shouldBe,
                    number_format($diff, 2) . ' AED',
                ];
            })->toArray()
        );
        
        if ($mismatched->count() > 10) {
            $this->info("... и ещё " . ($mismatched->count() - 10) . " записей");
            $this->newLine();
        }
        
        // Посчитать общую разницу
        $totalDiff = $mismatched->sum(function ($reward) {
            return $reward->reward_amount - ($reward->amount_fils / 100);
        });
        
        $this->warn("📊 Общая разница: " . number_format($totalDiff, 2) . " AED");
        $this->newLine();
        
        // Dry run - только показать, не изменять
        if ($this->option('dry-run')) {
            $this->info('ℹ️  Режим dry-run: данные НЕ были изменены');
            $this->info('💡 Для синхронизации запустите без флага --dry-run');
            return 0;
        }
        
        // Запросить подтверждение
        if (!$this->confirm('🔧 Синхронизировать данные? Это обновит amount_fils на основе reward_amount', false)) {
            $this->info('❌ Синхронизация отменена');
            return 0;
        }
        
        $this->newLine();
        $this->info('🔄 Начинаем синхронизацию...');
        
        $bar = $this->output->createProgressBar($mismatched->count());
        $bar->start();
        
        $synced = 0;
        $errors = 0;
        
        foreach ($mismatched as $reward) {
            try {
                $reward->update([
                    'amount_fils' => (int)($reward->reward_amount * 100)
                ]);
                $synced++;
            } catch (\Exception $e) {
                $errors++;
                $this->newLine();
                $this->error("Ошибка при обновлении записи ID {$reward->id}: {$e->getMessage()}");
            }
            $bar->advance();
        }
        
        $bar->finish();
        $this->newLine(2);
        
        // Результаты
        if ($errors === 0) {
            $this->info("✅ Синхронизация успешно завершена!");
            $this->info("📝 Обновлено записей: {$synced}");
        } else {
            $this->warn("⚠️  Синхронизация завершена с ошибками");
            $this->info("✅ Успешно обновлено: {$synced}");
            $this->error("❌ Ошибок: {$errors}");
        }
        
        $this->newLine();
        $this->info('💡 Рекомендация: Проверьте данные в админ-панели и дашборде партнёров');
        
        return 0;
    }
}




