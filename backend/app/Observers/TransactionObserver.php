<?php

namespace App\Observers;

use App\Models\Transaction;
use App\Services\PartnerRewardService;
use Illuminate\Support\Facades\Log;

class TransactionObserver
{
    private PartnerRewardService $rewardService;

    public function __construct(PartnerRewardService $rewardService)
    {
        $this->rewardService = $rewardService;
    }

    /**
     * Handle the Transaction "created" event.
     */
    public function created(Transaction $transaction): void
    {
        // Проверяем, что транзакция принадлежит исполнителю
        if (!$transaction->user || $transaction->user->type !== 0) {
            return;
        }

        $executor = $transaction->user;
        
        // Если это списание исполнителя за отклик
        if ($transaction->type === 'response_payment') {
            $amountAed = abs($transaction->amount_aed ?? 0);
            
            if ($amountAed > 0) {
                Log::info('Processing partner reward for response payment', [
                    'transaction_id' => $transaction->id,
                    'executor_id' => $executor->id,
                    'amount_aed' => $amountAed,
                ]);
                
                $this->rewardService->processExecutorActivity($executor, $amountAed, 'response_payment');
            }
        }
        
        // Если это пополнение баланса исполнителя
        if ($transaction->type === 'top_up') {
            $amountAed = $transaction->amount_aed ?? 0;
            
            if ($amountAed > 0) {
                Log::info('Processing partner reward for top up', [
                    'transaction_id' => $transaction->id,
                    'executor_id' => $executor->id,
                    'amount_aed' => $amountAed,
                ]);
                
                $this->rewardService->processExecutorActivity($executor, $amountAed, 'top_up');
            }
        }
    }
}

