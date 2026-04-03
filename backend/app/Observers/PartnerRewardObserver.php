<?php

namespace App\Observers;

use App\Models\PartnerReward;
use App\Models\Partner;

class PartnerRewardObserver
{
    /**
     * Handle the PartnerReward "created" event.
     */
    public function created(PartnerReward $partnerReward): void
    {
        // Получаем партнёра, который получил вознаграждение
        $partner = $partnerReward->partner;
        
        if (!$partner) {
            return;
        }
        
        // ✅ ИСПРАВЛЕНИЕ: Обновляем баланс и заработок партнёра
        $amountAed = $partnerReward->amount_fils / 100.0;
        
        // Обновляем только если это одобренная награда
        if ($partnerReward->status === 'approved') {
            $partner->increment('balance_aed', $amountAed);
            $partner->increment('total_earned_aed', $amountAed);
        }
        
        // Если у партнёра есть менеджер - обновляем его статистику
        if ($partner->manager_id) {
            $manager = Partner::find($partner->manager_id);
            
            if ($manager && $manager->isManager()) {
                // Добавляем доход к общей сумме менеджера
                $manager->total_partners_revenue_fils += $partnerReward->amount_fils;
                $manager->save();
                
                // Проверяем и обновляем уровень менеджера
                $manager->updateManagerLevel();
            }
        }
    }
}


