<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use Orchid\Filters\Filterable;
use Orchid\Screen\AsSource;

class Partner extends Model
{
    use HasFactory, AsSource, Filterable;

    protected $fillable = [
        'partner_id',
        'name',
        'email',
        'phone',
        'description',
        'manager_id',
        'user_id',
        'partner_level', // ✅ ДОБАВЛЕНО: 1=Manager, 2=Partner
        'reward_type',
        'reward_value',
        'min_payout',
        'custom_conditions',
        'total_referrals',
        'active_referrals',
        'total_earnings',
        'paid_earnings',
        'pending_earnings',
        'is_active',
        'auto_approve',
        'last_activity_at',
        'metadata',
        'source',
        'manager_level',
        'total_partners_revenue_fils',
        'current_reward_rate',
        'activity_bonus_rate',
        'balance_aed',
        'total_earned_aed',
        'total_withdrawn_aed',
        'stripe_account_id',
        'stripe_account_status',
    ];

    protected $casts = [
        'custom_conditions' => 'array',
        'metadata' => 'array',
        'is_active' => 'boolean',
        'auto_approve' => 'boolean',
        'last_activity_at' => 'datetime',
        'total_earnings' => 'decimal:2',
        'paid_earnings' => 'decimal:2',
        'pending_earnings' => 'decimal:2',
        'reward_value' => 'decimal:2',
        'min_payout' => 'decimal:2',
        'partner_level' => 'integer', // ✅ ДОБАВЛЕНО: 1=Manager, 2=Partner
        'manager_level' => 'integer',
        'total_partners_revenue_fils' => 'integer',
        'current_reward_rate' => 'decimal:2',
        'activity_bonus_rate' => 'decimal:2',
        'balance_aed' => 'decimal:2',
        'total_earned_aed' => 'decimal:2',
        'total_withdrawn_aed' => 'decimal:2',
    ];

    protected $allowedFilters = [
        'partner_id',
        'name',
        'email',
        'manager_id',
        'is_active',
        'reward_type',
    ];

    protected $allowedSorts = [
        'id',
        'name',
        'total_earnings',
        'total_referrals',
        'created_at',
        'last_activity_at',
    ];

    // Константы
    public const REWARD_TYPE_FIXED = 'fixed';
    public const REWARD_TYPE_PERCENTAGE = 'percentage';

    /**
     * Связь с менеджером
     */
    public function manager(): BelongsTo
    {
        return $this->belongsTo(Manager::class);
    }

    /**
     * Связь с пользователем (если партнер = исполнитель)
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Привлеченные пользователи
     */
    public function referredUsers(): HasMany
    {
        return $this->hasMany(User::class, 'partner_id', 'partner_id');
    }

    /**
     * Активные привлеченные пользователи
     */
    public function activeReferredUsers(): HasMany
    {
        return $this->referredUsers()
            ->where('created_at', '>=', now()->subDays(30))
            ->whereHas('orders'); // Есть заказы
    }

    /**
     * Вознаграждения партнера
     */
    public function rewards(): HasMany
    {
        return $this->hasMany(PartnerReward::class);
    }

    /**
     * Одобренные вознаграждения
     */
    public function approvedRewards(): HasMany
    {
        return $this->rewards()->where('status', 'approved');
    }

    /**
     * Выплаченные вознаграждения
     */
    public function paidRewards(): HasMany
    {
        return $this->rewards()->where('status', 'paid');
    }

    /**
     * Генерация уникального partner_id
     */
    public static function generatePartnerId(): string
    {
        do {
            $partnerId = 'P' . strtoupper(Str::random(8));
        } while (self::where('partner_id', $partnerId)->exists());

        return $partnerId;
    }

    /**
     * Получить реферальную ссылку
     */
    public function getReferralLink(): string
    {
        return config('app.url') . '/ref/' . $this->partner_id;
    }

    /**
     * Получить ссылку для мобильного приложения
     */
    public function getMobileReferralLink(): string
    {
        return "https://buildlify.site/ref/{$this->partner_id}";
    }

    /**
     * Рассчитать вознаграждение
     */
    public function calculateReward(float $baseAmount): float
    {
        if ($this->reward_type === self::REWARD_TYPE_FIXED) {
            return $this->reward_value;
        }

        return $baseAmount * ($this->reward_value / 100);
    }

    /**
     * Обновить статистику
     */
    public function updateStats(): void
    {
        $this->update([
            'total_referrals' => $this->referredUsers()->count(),
            'active_referrals' => $this->activeReferredUsers()->count(),
            'total_earnings' => $this->rewards()->sum('reward_amount'),
            'paid_earnings' => $this->paidRewards()->sum('reward_amount'),
            'pending_earnings' => $this->approvedRewards()->sum('reward_amount'),
            'last_activity_at' => now(),
        ]);
    }

    /**
     * Проверить, можно ли вывести средства
     */
    public function canWithdraw(): bool
    {
        return $this->is_active && 
               $this->pending_earnings >= $this->min_payout;
    }

    /**
     * Скоуп для активных партнеров
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Скоуп для партнеров менеджера
     */
    public function scopeForManager($query, $managerId)
    {
        return $query->where('manager_id', $managerId);
    }

    // ========== НОВЫЕ МЕТОДЫ ДЛЯ UPGRADE ==========

    /**
     * Связь с пользователем-партнёром
     */
    public function partnerUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Выводы средств
     */
    public function withdrawals(): HasMany
    {
        return $this->hasMany(PartnerWithdrawal::class);
    }

    /**
     * Проверка уровня
     */
    public function isManager(): bool
    {
        return $this->partner_level === 1;
    }

    public function isPartner(): bool
    {
        return $this->partner_level === 2;
    }

    /**
     * Партнёры под менеджером (если это менеджер)
     */
    public function subPartners(): HasMany
    {
        return $this->hasMany(Partner::class, 'manager_id');
    }

    /**
     * Начислить вознаграждение
     */
    public function addReward(float $amountAed, string $type, array $metadata = []): PartnerReward
    {
        $amountFils = (int)($amountAed * 100);
        $baseAmount = $metadata['activity_amount_aed'] ?? $amountAed;
        
        $reward = $this->rewards()->create([
            'user_id' => $metadata['executor_id'] ?? null,
            'amount_fils' => $amountFils,
            'reward_type' => $type,
            'status' => 'approved',
            'metadata' => $metadata,
            // ✅ ИСПРАВЛЕНО: Добавлены обязательные поля для старой системы
            'base_amount' => $baseAmount,
            'reward_rate' => 5.00, // 5% для партнёра
            'reward_amount' => $amountAed,
        ]);
        
        // ✅ ИСПРАВЛЕНИЕ: Баланс теперь обновляется в PartnerRewardObserver
        // Это избегает дублирования и гарантирует консистентность данных
        
        return $reward;
    }

    /**
     * Вывести средства
     */
    public function withdraw(float $amountAed): PartnerWithdrawal
    {
        if ($amountAed > $this->balance_aed) {
            throw new \Exception('Insufficient balance');
        }
        
        $amountFils = (int)($amountAed * 100);
        
        $withdrawal = $this->withdrawals()->create([
            'amount_aed' => $amountAed,
            'amount_fils' => $amountFils,
            'method' => 'stripe',
            'status' => PartnerWithdrawal::STATUS_PENDING,
            'requested_at' => now(),
        ]);
        
        // Уменьшаем баланс
        $this->decrement('balance_aed', $amountAed);
        
        return $withdrawal;
    }

    /**
     * История изменений уровня менеджера
     */
    public function levelHistory(): HasMany
    {
        return $this->hasMany(ManagerLevelHistory::class, 'manager_id');
    }

    /**
     * Получить AED эквивалент дохода партнёров
     */
    public function getTotalPartnersRevenueAedAttribute(): float
    {
        return $this->total_partners_revenue_fils / 100.0;
    }

    /**
     * Получить эффективную ставку вознаграждения
     */
    public function getEffectiveRewardRateAttribute(): float
    {
        return $this->current_reward_rate + $this->activity_bonus_rate;
    }

    /**
     * Обновить уровень менеджера на основе дохода партнёров
     */
    public function updateManagerLevel(): void
    {
        if (!$this->isManager()) {
            return;
        }

        $oldLevel = $this->manager_level;
        $oldRate = $this->current_reward_rate;
        
        // Определяем новый уровень на основе дохода
        $revenue = $this->total_partners_revenue_aed;
        
        if ($revenue >= 120000) {
            $this->manager_level = 3;
            $this->current_reward_rate = 20.00;
        } elseif ($revenue >= 40000) {
            $this->manager_level = 2;
            $this->current_reward_rate = 15.00;
        } else {
            $this->manager_level = 1;
            $this->current_reward_rate = 10.00;
        }
        
        // Проверяем бонус за активность
        $this->updateActivityBonus();
        
        // Если уровень изменился - записываем в историю
        if ($oldLevel !== $this->manager_level) {
            $this->levelHistory()->create([
                'old_level' => $oldLevel,
                'new_level' => $this->manager_level,
                'old_rate' => $oldRate,
                'new_rate' => $this->current_reward_rate,
                'revenue_at_change' => $revenue,
            ]);
        }
        
        $this->save();
    }

    /**
     * Обновить бонус за активность партнёров
     */
    public function updateActivityBonus(): void
    {
        if (!$this->isManager()) {
            $this->activity_bonus_rate = 0.00;
            return;
        }

        // Получаем всех партнёров менеджера
        $totalPartners = Partner::where('manager_id', $this->id)->count();
        
        if ($totalPartners === 0) {
            $this->activity_bonus_rate = 0.00;
            return;
        }
        
        // Считаем активных партнёров (с вознаграждениями в текущем месяце)
        $activePartners = Partner::where('manager_id', $this->id)
            ->whereHas('rewards', function ($query) {
                $query->whereMonth('created_at', now()->month)
                      ->whereYear('created_at', now()->year);
            })
            ->count();
        
        $activityRate = ($activePartners / $totalPartners) * 100;
        
        // Если ≥70% активны - даём бонус +5%
        $this->activity_bonus_rate = $activityRate >= 70 ? 5.00 : 0.00;
    }

    /**
     * Получить прогресс до следующего уровня
     */
    public function getLevelProgress(): array
    {
        if (!$this->isManager()) {
            return [];
        }

        $revenue = $this->total_partners_revenue_aed;
        $level = $this->manager_level;
        
        // Границы уровней
        $levels = [
            1 => ['min' => 0, 'max' => 40000],
            2 => ['min' => 40000, 'max' => 120000],
            3 => ['min' => 120000, 'max' => null], // Без верхней границы
        ];
        
        $currentLevel = $levels[$level];
        
        if ($level === 3) {
            // Максимальный уровень - прогресс 100%
            return [
                'level' => 3,
                'current' => $revenue,
                'target' => null,
                'progress' => 100,
                'next_level_rate' => null,
            ];
        }
        
        $current = $revenue - $currentLevel['min'];
        $target = $currentLevel['max'] - $currentLevel['min'];
        $progress = $target > 0 ? ($current / $target) * 100 : 0;
        
        // Ставка следующего уровня
        $nextLevelRates = [1 => 15, 2 => 20, 3 => null];
        
        return [
            'level' => $level,
            'current' => $revenue,
            'target' => $currentLevel['max'],
            'progress' => min(100, max(0, $progress)),
            'next_level_rate' => $nextLevelRates[$level],
        ];
    }

    /**
     * Получить статистику активности партнёров
     */
    public function getActivityStats(): array
    {
        if (!$this->isManager()) {
            return [
                'total' => 0,
                'active' => 0,
                'rate' => 0,
                'bonus_active' => false,
            ];
        }

        $totalPartners = Partner::where('manager_id', $this->id)->count();
        
        if ($totalPartners === 0) {
            return [
                'total' => 0,
                'active' => 0,
                'rate' => 0,
                'bonus_active' => false,
            ];
        }
        
        $activePartners = Partner::where('manager_id', $this->id)
            ->whereHas('rewards', function ($query) {
                $query->whereMonth('created_at', now()->month)
                      ->whereYear('created_at', now()->year);
            })
            ->count();
        
        $rate = ($activePartners / $totalPartners) * 100;
        
        return [
            'total' => $totalPartners,
            'active' => $activePartners,
            'rate' => round($rate, 1),
            'bonus_active' => $rate >= 70,
        ];
    }
}
