<?php

namespace App\Console\Commands;

use App\Models\Partner;
use App\Models\PartnerReward;
use App\Models\PartnerWithdrawal;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class SyncPartnerBalances extends Command
{
    protected $signature = 'partner:sync-balances {--dry-run : Perform a dry run without making changes}';
    protected $description = 'Synchronizes partner total_earned_aed and balance_aed based on partner_rewards and withdrawals';

    public function handle()
    {
        $isDryRun = $this->option('dry-run');

        $this->info('Starting synchronization of partner balances...');

        $partners = Partner::all();

        if ($partners->isEmpty()) {
            $this->info('No partners found. Exiting.');
            return Command::SUCCESS;
        }

        $updated = 0;
        $unchanged = 0;

        foreach ($partners as $partner) {
            $this->line("Processing Partner: {$partner->name} (ID: {$partner->id}, Level: {$partner->partner_level})");

            // Вычисляем общий заработок из partner_rewards (только approved)
            $rewards = PartnerReward::where('partner_id', $partner->id)
                ->where('status', 'approved')
                ->get();
            
            $calculatedEarned = 0;
            foreach ($rewards as $reward) {
                // Используем amount_fils если есть, иначе берем reward_amount (для старых записей)
                if ($reward->amount_fils > 0) {
                    $calculatedEarned += $reward->amount_fils / 100.0;
                } else {
                    $calculatedEarned += (float)$reward->reward_amount;
                }
            }

            // Вычисляем общую сумму выводов (только completed и processing)
            $totalWithdrawnAed = PartnerWithdrawal::where('partner_id', $partner->id)
                ->whereIn('status', ['completed', 'processing'])
                ->sum('amount_aed');
            
            // Если выводов нет, то 0
            $totalWithdrawnAed = $totalWithdrawnAed ?? 0;

            // Вычисляем баланс
            $calculatedBalance = $calculatedEarned - $totalWithdrawnAed;

            // Текущие значения
            $currentEarned = (float)$partner->total_earned_aed;
            $currentBalance = (float)$partner->balance_aed;

            $earnedDiff = abs($currentEarned - $calculatedEarned);
            $balanceDiff = abs($currentBalance - $calculatedBalance);
            $withdrawnDiff = abs((float)$partner->total_withdrawn_aed - $totalWithdrawnAed);

            if ($earnedDiff > 0.01 || $balanceDiff > 0.01 || $withdrawnDiff > 0.01) {
                $this->warn("  Mismatch found for Partner {$partner->id}:");
                $this->warn("    Current total_earned_aed: {$currentEarned}, Calculated: {$calculatedEarned}");
                $this->warn("    Current balance_aed: {$currentBalance}, Calculated: {$calculatedBalance}");
                $this->warn("    Current total_withdrawn_aed: {$partner->total_withdrawn_aed}, Calculated: {$totalWithdrawnAed}");

                if (!$isDryRun) {
                    $partner->total_earned_aed = $calculatedEarned;
                    $partner->balance_aed = $calculatedBalance;
                    $partner->total_withdrawn_aed = $totalWithdrawnAed;
                    $partner->save();
                    $this->info("    ✅ Updated partner {$partner->id}");
                    $updated++;
                } else {
                    $this->info("    (Dry run) Partner {$partner->id} would be updated.");
                    $updated++;
                }
            } else {
                $this->line("  ✓ Partner {$partner->id} balances are already synchronized.");
                $unchanged++;
            }
        }

        $this->newLine();
        $this->info("Synchronization completed:");
        $this->info("  Updated: {$updated}");
        $this->info("  Unchanged: {$unchanged}");
        
        if ($isDryRun) {
            $this->warn('This was a dry run. Run without --dry-run to apply changes.');
        }

        return Command::SUCCESS;
    }
}

