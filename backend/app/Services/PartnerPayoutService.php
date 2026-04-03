<?php

namespace App\Services;

use App\Models\Partner;
use App\Models\PartnerWithdrawal;
use Stripe\Stripe;
use Stripe\Transfer;
use Illuminate\Support\Facades\Log;

class PartnerPayoutService
{
    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }
    
    /**
     * Обработать вывод средств партнёра
     */
    public function processWithdrawal(PartnerWithdrawal $withdrawal): bool
    {
        $partner = $withdrawal->partner;
        
        if (!$partner->stripe_account_id) {
            $withdrawal->update([
                'status' => PartnerWithdrawal::STATUS_FAILED,
                'failure_reason' => 'Stripe account not connected',
            ]);
            return false;
        }
        
        try {
            $withdrawal->update(['status' => PartnerWithdrawal::STATUS_PROCESSING]);
            
            // Создаём трансфер в Stripe (в центах)
            $amountCents = $withdrawal->amount_fils; // 1 AED = 100 fils = 100 cents
            
            $transfer = Transfer::create([
                'amount' => $amountCents,
                'currency' => 'aed',
                'destination' => $partner->stripe_account_id,
                'description' => "Partner payout for {$partner->name}",
                'metadata' => [
                    'partner_id' => $partner->id,
                    'withdrawal_id' => $withdrawal->id,
                ],
            ]);
            
            $withdrawal->update([
                'status' => PartnerWithdrawal::STATUS_COMPLETED,
                'stripe_transfer_id' => $transfer->id,
                'completed_at' => now(),
            ]);
            
            $partner->increment('total_withdrawn_aed', $withdrawal->amount_aed);
            
            Log::info('Partner withdrawal completed', [
                'withdrawal_id' => $withdrawal->id,
                'partner_id' => $partner->id,
                'amount_aed' => $withdrawal->amount_aed,
                'transfer_id' => $transfer->id,
            ]);
            
            return true;
            
        } catch (\Exception $e) {
            $withdrawal->update([
                'status' => PartnerWithdrawal::STATUS_FAILED,
                'failure_reason' => $e->getMessage(),
            ]);
            
            // Возвращаем средства на баланс
            $partner->increment('balance_aed', $withdrawal->amount_aed);
            
            Log::error('Partner withdrawal failed', [
                'withdrawal_id' => $withdrawal->id,
                'partner_id' => $partner->id,
                'error' => $e->getMessage(),
            ]);
            
            return false;
        }
    }
}

