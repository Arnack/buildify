<?php

namespace App\Observers;

use App\Models\WalletTransaction;
use App\Services\PartnerRewardService;
use Illuminate\Support\Facades\Log;

class WalletTransactionObserver
{
    private PartnerRewardService $rewardService;

    public function __construct(PartnerRewardService $rewardService)
    {
        $this->rewardService = $rewardService;
    }

    /**
     * Handle the WalletTransaction "created" event.
     */
    public function created(WalletTransaction $transaction): void
    {
        try {
            // Проверяем, что это пополнение баланса
            if ($transaction->type === 'top_up' && $transaction->user) {
                $amountAed = abs($transaction->amount);
                
                // Проверяем, что пользователь - исполнитель (type = 0)
                if ($amountAed > 0 && $transaction->user->type === 0) {
                    Log::info('🎯 Processing partner reward for wallet top-up', [
                        'transaction_id' => $transaction->id,
                        'user_id' => $transaction->user->id,
                        'partner_id' => $transaction->user->partner_id,
                        'amount_aed' => $amountAed,
                    ]);
                    
                    // Обрабатываем синхронно, но в отдельной транзакции
                    $this->rewardService->processExecutorActivity(
                        $transaction->user,
                        $amountAed,
                        'top_up'
                    );
                    
                    Log::info('✅ Partner reward processed successfully');
                }
            }
        } catch (\Exception $e) {
            Log::error('❌ Failed to process partner reward for wallet transaction', [
                'transaction_id' => $transaction->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            // НЕ бросаем исключение дальше - не должны блокировать пополнение баланса
        }
    }
}

