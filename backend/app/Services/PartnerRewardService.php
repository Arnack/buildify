<?php

namespace App\Services;

use App\Models\Partner;
use App\Models\User;
use App\Models\Transaction;
use App\Enums\Partner\Level;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PartnerRewardService
{
    /**
     * Начислить вознаграждение за активность исполнителя
     * 
     * @param User $executor Исполнитель
     * @param float $amountAed Сумма активности в AED
     * @param string $type Тип активности (response_payment, top_up, etc)
     */
    public function processExecutorActivity(User $executor, float $amountAed, string $type): void
    {
        // Проверяем, привлечён ли исполнитель через партнёра
        if (!$executor->partner_id) {
            return;
        }
        
        $partner = Partner::where('partner_id', $executor->partner_id)
            ->where('is_active', true)
            ->first();
            
        if (!$partner) {
            Log::warning('Partner not found for executor', [
                'executor_id' => $executor->id,
                'partner_id' => $executor->partner_id,
            ]);
            return;
        }
        
        DB::beginTransaction();
        
        try {
            // 1. Начисляем партнёру (5% от активности)
            $partnerRewardAed = $amountAed * 0.05;
            
            $partner->addReward($partnerRewardAed, $type, [
                'executor_id' => $executor->id,
                'executor_name' => $executor->name,
                'activity_amount_aed' => $amountAed,
                'activity_type' => $type,
            ]);
            
            Log::info('Partner reward added', [
                'partner_id' => $partner->id,
                'amount_aed' => $partnerRewardAed,
                'executor_id' => $executor->id,
            ]);
            
            // 2. Если партнёр под менеджером, начисляем менеджеру (10% от вознаграждения партнёра)
            if ($partner->manager_id && $partner->manager) {
                $managerRewardAed = $partnerRewardAed * 0.10;
                $amountFils = (int)($managerRewardAed * 100);
                
                $partner->manager->rewards()->create([
                    'partner_id' => $partner->id,
                    'amount_fils' => $amountFils,
                    'reward_type' => $type,
                    'status' => 'approved',
                    'metadata' => [
                        'executor_id' => $executor->id,
                        'partner_reward_aed' => $partnerRewardAed,
                        'activity_amount_aed' => $amountAed,
                    ],
                ]);
                
                // ✅ ИСПРАВЛЕНИЕ: Баланс теперь обновляется в PartnerRewardObserver
                // Это гарантирует консистентность данных и избегает дублирования
                
                Log::info('Manager reward added', [
                    'manager_id' => $partner->manager->id,
                    'amount_aed' => $managerRewardAed,
                    'partner_id' => $partner->id,
                ]);
            }
            
            DB::commit();
            
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to process partner rewards', [
                'error' => $e->getMessage(),
                'executor_id' => $executor->id,
                'partner_id' => $partner->id,
            ]);
        }
    }
}

