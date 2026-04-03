<?php

namespace App\Http\Controllers;

use App\Models\Partner;
use App\Models\User;
use App\Services\PartnerPayoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use App\Enums\Partner\Level;

class PartnerDashboardController extends Controller
{
    private PartnerPayoutService $payoutService;

    public function __construct(PartnerPayoutService $payoutService)
    {
        $this->payoutService = $payoutService;
    }

    /**
     * Получить данные дашборда партнёра
     */
    public function getDashboard(Request $request): JsonResponse
    {
        $user = Auth::user();
        
        // Проверяем, что пользователь - партнёр (type = 4) или менеджер (type = 3)
        if (!in_array($user->type, [3, 4])) {
            return response()->json([
                'success' => false,
                'error' => 'Access denied. Partner role required.',
            ], 403);
        }
        
        // ✅ ИСПРАВЛЕНО: Автоматически создаём профиль если его нет
        $partner = $user->getOrCreatePartnerProfile();
        
        // Загружаем связи
        $partner->load(['referredUsers', 'rewards', 'withdrawals']);
        
        // Получаем параметры фильтрации по периоду
        $period = $request->input('period', 'all_time'); // all_time, this_month, last_month, custom
        $startDate = $request->input('start_date'); // для custom периода
        $endDate = $request->input('end_date'); // для custom периода
        
        // Базовая статистика
        $totalReferrals = $partner->referredUsers()->count();
        $activeReferrals = $partner->referredUsers()
            ->where('created_at', '>=', now()->subDays(30))
            ->count();
        
        // ✅ ИСПРАВЛЕНИЕ: Для менеджера считаем ТОЛЬКО его доход (за рефералов + комиссия за партнёров)
        if ($partner->isManager()) {
            // 1. Доход за рефералов (исполнителей)
            $referralIds = User::where('partner_id', $partner->partner_id)
                ->where('type', 0)
                ->pluck('id');
            
            // Вычисляем заработок в зависимости от периода
            $periodEarningsFromReferrals = 0;
            $thisMonthEarningsFromReferrals = 0;
            $lastMonthEarningsFromReferrals = 0;
            
            if ($referralIds->isNotEmpty()) {
                $query = \App\Models\PartnerReward::where('partner_id', $partner->id)
                    ->whereIn('user_id', $referralIds);
                
                switch ($period) {
                    case 'this_month':
                        $periodEarningsFromReferrals = (clone $query)
                            ->whereMonth('created_at', now()->month)
                            ->whereYear('created_at', now()->year)
                            ->sum('reward_amount');
                        break;
                    case 'last_month':
                        $periodEarningsFromReferrals = (clone $query)
                            ->whereMonth('created_at', now()->subMonth()->month)
                            ->whereYear('created_at', now()->subMonth()->year)
                            ->sum('reward_amount');
                        break;
                    case 'custom':
                        if ($startDate) {
                            $query->whereDate('created_at', '>=', $startDate);
                        }
                        if ($endDate) {
                            $query->whereDate('created_at', '<=', $endDate);
                        }
                        $periodEarningsFromReferrals = $query->sum('reward_amount');
                        break;
                    default: // all_time
                        $periodEarningsFromReferrals = $query->sum('reward_amount');
                        break;
                }
                
                $thisMonthEarningsFromReferrals = \App\Models\PartnerReward::where('partner_id', $partner->id)
                    ->whereIn('user_id', $referralIds)
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->sum('reward_amount');
                
                $lastMonthEarningsFromReferrals = \App\Models\PartnerReward::where('partner_id', $partner->id)
                    ->whereIn('user_id', $referralIds)
                    ->whereMonth('created_at', now()->subMonth()->month)
                    ->whereYear('created_at', now()->subMonth()->year)
                    ->sum('reward_amount');
            }
            
            // 2. Комиссия за партнёров (10% от их заработка)
            $subPartnerIds = $partner->subPartners()->pluck('id');
            $periodEarningsFromPartners = 0;
            $thisMonthEarningsFromPartners = 0;
            $lastMonthEarningsFromPartners = 0;
            
            if ($subPartnerIds->isNotEmpty()) {
                $query = \App\Models\PartnerReward::whereIn('partner_id', $subPartnerIds)
                    ->where('status', 'approved');
                
                switch ($period) {
                    case 'this_month':
                        $partnerEarnings = (clone $query)
                            ->whereMonth('created_at', now()->month)
                            ->whereYear('created_at', now()->year)
                            ->sum('amount_fils') / 100;
                        $periodEarningsFromPartners = $partnerEarnings * 0.10;
                        break;
                    case 'last_month':
                        $partnerEarnings = (clone $query)
                            ->whereMonth('created_at', now()->subMonth()->month)
                            ->whereYear('created_at', now()->subMonth()->year)
                            ->sum('amount_fils') / 100;
                        $periodEarningsFromPartners = $partnerEarnings * 0.10;
                        break;
                    case 'custom':
                        if ($startDate) {
                            $query->whereDate('created_at', '>=', $startDate);
                        }
                        if ($endDate) {
                            $query->whereDate('created_at', '<=', $endDate);
                        }
                        $partnerEarnings = $query->sum('amount_fils') / 100;
                        $periodEarningsFromPartners = $partnerEarnings * 0.10;
                        break;
                    default: // all_time
                        $partnerEarnings = $query->sum('amount_fils') / 100;
                        $periodEarningsFromPartners = $partnerEarnings * 0.10;
                        break;
                }
                
                $thisMonthPartnerEarnings = \App\Models\PartnerReward::whereIn('partner_id', $subPartnerIds)
                    ->where('status', 'approved')
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->sum('amount_fils') / 100;
                $thisMonthEarningsFromPartners = $thisMonthPartnerEarnings * 0.10;
                
                $lastMonthPartnerEarnings = \App\Models\PartnerReward::whereIn('partner_id', $subPartnerIds)
                    ->where('status', 'approved')
                    ->whereMonth('created_at', now()->subMonth()->month)
                    ->whereYear('created_at', now()->subMonth()->year)
                    ->sum('amount_fils') / 100;
                $lastMonthEarningsFromPartners = $lastMonthPartnerEarnings * 0.10;
            }
            
            // Итого доход менеджера
            $periodEarnings = $periodEarningsFromReferrals + $periodEarningsFromPartners;
            $thisMonthEarnings = $thisMonthEarningsFromReferrals + $thisMonthEarningsFromPartners;
            $lastMonthEarnings = $lastMonthEarningsFromReferrals + $lastMonthEarningsFromPartners;
            
        } else {
            // Для обычного партнёра - считаем его награды как раньше
            $periodEarningsQuery = $partner->rewards();
            
            switch ($period) {
                case 'this_month':
                    $periodEarningsQuery
                        ->whereMonth('created_at', now()->month)
                        ->whereYear('created_at', now()->year);
                    break;
                    
                case 'last_month':
                    $periodEarningsQuery
                        ->whereMonth('created_at', now()->subMonth()->month)
                        ->whereYear('created_at', now()->subMonth()->year);
                    break;
                    
                case 'custom':
                    if ($startDate) {
                        $periodEarningsQuery->whereDate('created_at', '>=', $startDate);
                    }
                    if ($endDate) {
                        $periodEarningsQuery->whereDate('created_at', '<=', $endDate);
                    }
                    break;
                    
                case 'all_time':
                default:
                    // Нет фильтра - все время
                    break;
            }
            
            $periodEarnings = $periodEarningsQuery->sum('reward_amount');
            
            $thisMonthEarnings = $partner->rewards()
                ->whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->sum('reward_amount');
            
            $lastMonthEarnings = $partner->rewards()
                ->whereMonth('created_at', now()->subMonth()->month)
                ->whereYear('created_at', now()->subMonth()->year)
                ->sum('reward_amount');
        }
        
        // Для менеджера вычисляем total_earned_aed и balance_aed как сумму за всё время
        $totalEarnedAed = $partner->total_earned_aed;
        $balanceAed = $partner->balance_aed;
        
        if ($partner->isManager()) {
            // Для менеджера: доход за рефералов + комиссия за партнёров (всё время)
            $referralIds = User::where('partner_id', $partner->partner_id)->where('type', 0)->pluck('id');
            $allTimeEarningsFromReferrals = 0;
            if ($referralIds->isNotEmpty()) {
                $allTimeEarningsFromReferrals = \App\Models\PartnerReward::where('partner_id', $partner->id)
                    ->whereIn('user_id', $referralIds)
                    ->sum('reward_amount');
            }
            
            $subPartnerIds = $partner->subPartners()->pluck('id');
            $allTimeEarningsFromPartners = 0;
            if ($subPartnerIds->isNotEmpty()) {
                $partnerEarnings = \App\Models\PartnerReward::whereIn('partner_id', $subPartnerIds)
                    ->where('status', 'approved')
                    ->sum('amount_fils') / 100;
                $allTimeEarningsFromPartners = $partnerEarnings * 0.10;
            }
            
            $totalEarnedAed = $allTimeEarningsFromReferrals + $allTimeEarningsFromPartners;
            $balanceAed = $totalEarnedAed - $partner->total_withdrawn_aed;
        }
        
        $data = [
            'partner' => [
                'id' => $partner->id,
                'name' => $partner->name,
                'partner_id' => $partner->partner_id,
                'level' => $partner->partner_level,
                'level_label' => $partner->partner_level === Level::Manager->value ? 'Manager' : 'Partner',
                'balance_aed' => (float)$balanceAed, // Для менеджера - правильный баланс
                'total_earned_aed' => (float)$totalEarnedAed, // Для менеджера - правильная сумма
                'total_withdrawn_aed' => (float)$partner->total_withdrawn_aed,
                'referral_link' => $partner->getMobileReferralLink(),
                'stripe_connected' => !empty($partner->stripe_account_id),
            ],
            'stats' => [
                'total_referrals' => $totalReferrals,
                'active_referrals' => $activeReferrals,
                'period_earnings' => (float)$periodEarnings, // Заработок за выбранный период
                'this_month_earnings' => (float)$thisMonthEarnings,
                'last_month_earnings' => (float)$lastMonthEarnings,
                'earnings_growth' => $lastMonthEarnings > 0 
                    ? round((($thisMonthEarnings - $lastMonthEarnings) / $lastMonthEarnings) * 100, 1)
                    : 0,
            ],
        ];
        
        // Если менеджер - добавляем статистику по партнёрам
        if ($partner->isManager()) {
            $subPartners = $partner->subPartners()
                ->with(['referredUsers', 'rewards'])
                ->get();
            
            $data['sub_partners'] = $subPartners->map(function($subPartner) {
                return [
                    'id' => $subPartner->id,
                    'name' => $subPartner->name,
                    'referrals_count' => $subPartner->referredUsers()->count(),
                    'total_earned_aed' => (float)$subPartner->total_earned_aed,
                    'is_active' => $subPartner->is_active,
                ];
            });
            
            $data['stats']['total_sub_partners'] = $subPartners->count();
            $data['stats']['active_sub_partners'] = $subPartners->where('is_active', true)->count();
            
            // ✅ НОВОЕ: Информация об уровне менеджера
            $data['manager_level'] = [
                'level' => $partner->manager_level,
                'current_rate' => $partner->current_reward_rate,
                'activity_bonus' => $partner->activity_bonus_rate,
                'effective_rate' => $partner->effective_reward_rate,
                'progress' => $partner->getLevelProgress(),
                'activity' => $partner->getActivityStats(),
                'total_revenue' => $partner->total_partners_revenue_aed,
            ];
        }
        
        return response()->json([
            'success' => true,
            'result' => $data,
        ]);
    }

    /**
     * Получить список партнёров менеджера (для модалки Total Partners)
     */
    public function getSubPartners(Request $request): JsonResponse
    {
        $user = Auth::user();
        
        if ($user->type !== 3) {
            return response()->json([
                'success' => false,
                'error' => 'Access denied. Partner role required.',
            ], 403);
        }
        
        $partner = $user->getOrCreatePartnerProfile();
        
        if (!$partner->isManager()) {
            return response()->json([
                'success' => false,
                'error' => 'Only managers can view sub-partners',
            ], 403);
        }
        
        // ✅ ИСПРАВЛЕНИЕ: Получаем Manager record из старой системы
        $manager = $user->managerProfile;
        if (!$manager) {
            return response()->json([
                'success' => false,
                'error' => 'Manager profile not found',
            ], 404);
        }
        
        // Параметры пагинации и фильтрации
        $page = $request->input('page', 1);
        $perPage = $request->input('per_page', 10);
        $filter = $request->input('filter', 'all'); // 'all' или 'active_this_month'
        
        // ✅ ИСПРАВЛЕНИЕ: Используем $manager->partners() вместо $partner->subPartners()
        // потому что в таблице partners поле manager_id ссылается на таблицу managers
        $query = $manager->partners()
            ->where('partner_level', 2) // Только партнеры, не менеджеры
            ->with(['referredUsers', 'rewards']);
        
        // Фильтр по активности в этом месяце
        if ($filter === 'active_this_month') {
            $query->whereHas('rewards', function($q) {
                $q->whereMonth('created_at', now()->month)
                  ->whereYear('created_at', now()->year);
            });
            
            // Сортировка по активности в этом месяце (самые активные сначала)
            $query->withSum([
                'rewards as this_month_earnings_sum' => function($q) {
                    $q->whereMonth('created_at', now()->month)
                      ->whereYear('created_at', now()->year);
                }
            ], 'amount_fils')
            ->orderByDesc('this_month_earnings_sum');
        } else {
            // Сортировка по дате создания (новые партнёры сначала)
            $query->orderBy('created_at', 'desc');
        }
        
        // Пагинация
        $subPartners = $query->paginate($perPage, ['*'], 'page', $page);
        
        // ✅ ИСПРАВЛЕНИЕ: Используем $manager->partners()
        $allSubPartnersQuery = $manager->partners()->where('partner_level', 2);
        
        if ($filter === 'active_this_month') {
            $allSubPartnersQuery->whereHas('rewards', function($q) {
                $q->whereMonth('created_at', now()->month)
                  ->whereYear('created_at', now()->year);
            });
        }
        
        $allSubPartnerIds = $allSubPartnersQuery->pluck('id');
        
        // Суммарная статистика по всем партнёрам (с учётом фильтра)
        if ($allSubPartnerIds->isEmpty()) {
            // Если нет партнёров, возвращаем 0
            $partnerEarningsFils = 0;
            $partnerEarningsSum = 0;
            $managerRewardsSum = 0;
        } else {
            if ($filter === 'active_this_month') {
                // За текущий месяц
                $partnerEarningsFils = \App\Models\PartnerReward::whereIn('partner_id', $allSubPartnerIds)
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->sum('amount_fils');
            } else {
                // За всё время
                $partnerEarningsFils = \App\Models\PartnerReward::whereIn('partner_id', $allSubPartnerIds)
                    ->sum('amount_fils');
            }
            
            // Конвертируем fils в AED
            $partnerEarningsSum = $partnerEarningsFils / 100.0;
            
            $managerRate = $partner->effective_reward_rate / 100;
            $managerRewardsSum = $partnerEarningsSum * $managerRate;
        }
        
        // Форматируем данные
        $data = $subPartners->map(function($subPartner) use ($partner) {
            // Считаем активность в этом месяце
            $thisMonthEarnings = $subPartner->rewards()
                ->whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->sum('reward_amount');
            
            $thisMonthReferrals = $subPartner->referredUsers()
                ->whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->count();
            
            // Вознаграждения менеджера от этого партнёра
            // Рассчитываем на основе заработка партнёра и текущей ставки менеджера
            $partnerRewardsFils = $subPartner->rewards()->sum('amount_fils');
            $partnerRewardsThisMonthFils = $subPartner->rewards()
                ->whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->sum('amount_fils');
            
            // Конвертируем fils в AED
            $partnerRewardsTotal = $partnerRewardsFils / 100.0;
            $partnerRewardsThisMonth = $partnerRewardsThisMonthFils / 100.0;
            
            // Применяем эффективную ставку менеджера (с учётом бонуса активности)
            $managerRate = $partner->effective_reward_rate / 100; // Конвертируем % в decimal
            $managerRewardsTotal = $partnerRewardsTotal * $managerRate;
            $managerRewardsThisMonth = $partnerRewardsThisMonth * $managerRate;
            
            return [
                'id' => $subPartner->id,
                'partner_id' => $subPartner->partner_id,
                'name' => $subPartner->name,
                'email' => $subPartner->email,
                'phone' => $subPartner->phone,
                'total_referrals' => $subPartner->referredUsers()->count(),
                'total_earned_aed' => (float)$subPartner->total_earned_aed,
                'balance_aed' => (float)$subPartner->balance_aed,
                'this_month_earnings' => (float)$thisMonthEarnings,
                'this_month_referrals' => $thisMonthReferrals,
                'manager_reward_total' => (float)$managerRewardsTotal,
                'manager_reward_this_month' => (float)$managerRewardsThisMonth,
                'is_active' => $subPartner->is_active,
                'is_active_this_month' => $thisMonthEarnings > 0 || $thisMonthReferrals > 0,
                'created_at' => $subPartner->created_at->format('Y-m-d'),
                'last_activity_at' => $subPartner->last_activity_at 
                    ? $subPartner->last_activity_at->format('Y-m-d H:i:s')
                    : null,
            ];
        });
        
        return response()->json([
            'success' => true,
            'result' => [
                'data' => $data,
                'pagination' => [
                    'current_page' => $subPartners->currentPage(),
                    'last_page' => $subPartners->lastPage(),
                    'per_page' => $subPartners->perPage(),
                    'total' => $subPartners->total(),
                    'from' => $subPartners->firstItem(),
                    'to' => $subPartners->lastItem(),
                ],
                'filter' => $filter,
                'summary' => [
                    'partner_earnings' => (float)$partnerEarningsSum,
                    'manager_rewards' => (float)$managerRewardsSum,
                ],
            ],
        ]);
    }

    /**
     * Получить список рефералов
     */
    public function getReferrals(Request $request): JsonResponse
    {
        $user = Auth::user();
        $partner = Partner::where('user_id', $user->id)->first();
        
        if (!$partner) {
            return response()->json(['success' => false, 'error' => 'Partner not found'], 404);
        }
        
        $perPage = $request->input('per_page', 10);
        $filter = $request->input('filter', 'all'); // 'all' or 'active'
        $page = $request->input('page', 1);
        
        // Базовый запрос - все исполнители с partner_id менеджера
        $query = User::where('partner_id', $partner->partner_id)
            ->where('type', 0); // Только исполнители
        
        // ✅ ИСПРАВЛЕНИЕ: Фильтр по активности через partner_rewards
        if ($filter === 'active') {
            $query->whereIn('id', function($subQuery) use ($partner) {
                $subQuery->select('user_id')
                    ->from('partner_rewards')
                    ->where('partner_id', $partner->id)
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->groupBy('user_id');
            });
            
            // Сортировка по сумме amount_fils в этом месяце (самые активные сначала)
            $query->addSelect([
                'this_month_activity' => \App\Models\PartnerReward::selectRaw('COALESCE(SUM(amount_fils), 0)')
                    ->whereColumn('user_id', 'users.id')
                    ->where('partner_id', $partner->id)
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
            ])
            ->orderByDesc('this_month_activity');
        } else {
            // Сортировка по дате регистрации (новые рефералы сначала)
            $query->orderBy('created_at', 'desc');
        }
        
        $referrals = $query->paginate($perPage, ['*'], 'page', $page);
        
        // Получаем все ID рефералов для расчёта суммарной статистики
        $allReferralsQuery = User::where('partner_id', $partner->partner_id)
            ->where('type', 0);
        
        // ✅ ИСПРАВЛЕНИЕ: Фильтр по активности через partner_rewards
        if ($filter === 'active') {
            $allReferralsQuery->whereIn('id', function($subQuery) use ($partner) {
                $subQuery->select('user_id')
                    ->from('partner_rewards')
                    ->where('partner_id', $partner->id)
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->groupBy('user_id');
            });
        }
        
        $allReferralIds = $allReferralsQuery->pluck('id');
        
        // Суммарная статистика по всем рефералам (с учётом фильтра)
        if ($allReferralIds->isEmpty()) {
            // Если нет рефералов, возвращаем 0
            $totalPurchasesSum = 0;
            $partnerRewardsSum = 0;
            $managerRewardsSum = 0;
        } else {
            if ($filter === 'active') {
                // За текущий месяц
                // ✅ ИСПРАВЛЕНИЕ: для партнеров считаем покупки из amount_fils в partner_rewards
                $rewardsQuery = \App\Models\PartnerReward::where('partner_id', $partner->id)
                    ->whereIn('user_id', $allReferralIds)
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year);
                
                $totalPurchasesSum = $rewardsQuery->sum('amount_fils') / 100.0;
                $partnerRewardsSum = $rewardsQuery->sum('reward_amount');
            } else {
                // За всё время
                // ✅ ИСПРАВЛЕНИЕ: для партнеров считаем покупки из amount_fils в partner_rewards
                $rewardsQuery = \App\Models\PartnerReward::where('partner_id', $partner->id)
                    ->whereIn('user_id', $allReferralIds);
                
                $totalPurchasesSum = $rewardsQuery->sum('amount_fils') / 100.0;
                $partnerRewardsSum = $rewardsQuery->sum('reward_amount');
            }
            
            // ✅ ИСПРАВЛЕНИЕ: managerRewardsSum = награды менеджера/партнера ИЗ partner_rewards
            // (не нужно умножать на процент, это уже награды)
            $managerRewardsSum = $partnerRewardsSum;
        }
        
        // Формируем данные
        $data = $referrals->map(function ($referral) use ($partner) {
            // ✅ ИСПРАВЛЕНИЕ: Сумма покупок считается из amount_fils в partner_rewards
            $totalPurchases = \App\Models\PartnerReward::where('partner_id', $partner->id)
                ->where('user_id', $referral->id)
                ->sum('amount_fils') / 100.0;
            
            // Сумма покупок в этом месяце
            $thisMonthPurchases = \App\Models\PartnerReward::where('partner_id', $partner->id)
                ->where('user_id', $referral->id)
                ->whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->sum('amount_fils') / 100.0;
            
            // Вознаграждение партнёра/менеджера от этого реферала
            $partnerRewardsTotal = \App\Models\PartnerReward::where('partner_id', $partner->id)
                ->where('user_id', $referral->id)
                ->sum('reward_amount');
            
            $partnerRewardsThisMonth = \App\Models\PartnerReward::where('partner_id', $partner->id)
                ->where('user_id', $referral->id)
                ->whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->sum('reward_amount');
            
            // ✅ ИСПРАВЛЕНИЕ: для менеджера/партнера это УЖЕ их награды, не нужно умножать на процент
            $managerRewardTotal = $partnerRewardsTotal;
            $managerRewardThisMonth = $partnerRewardsThisMonth;
            
            // Проверка активности в этом месяце
            $isActiveThisMonth = $thisMonthPurchases > 0;
            
            return [
                'id' => $referral->id,
                'name' => $referral->name,
                'email' => $referral->email,
                'phone' => $referral->phone,
                'status' => $referral->status,
                'created_at' => $referral->created_at->format('Y-m-d'),
                'total_purchases' => (float)$totalPurchases,
                'this_month_purchases' => (float)$thisMonthPurchases,
                'manager_reward_total' => (float)$managerRewardTotal,
                'manager_reward_this_month' => (float)$managerRewardThisMonth,
                'is_active_this_month' => $isActiveThisMonth,
            ];
        });
        
        return response()->json([
            'success' => true,
            'result' => [
                'data' => $data,
                'pagination' => [
                    'current_page' => $referrals->currentPage(),
                    'last_page' => $referrals->lastPage(),
                    'per_page' => $referrals->perPage(),
                    'total' => $referrals->total(),
                    'from' => $referrals->firstItem(),
                    'to' => $referrals->lastItem(),
                ],
                'filter' => $filter,
                'summary' => [
                    'total_purchases' => (float)$totalPurchasesSum,
                    'manager_rewards' => (float)$managerRewardsSum,
                ],
            ],
        ]);
    }

    /**
     * Запросить вывод средств
     */
    public function requestWithdrawal(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'amount' => 'required|numeric|min:100|max:100000',
        ]);
        
        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }
        
        $user = Auth::user();
        $partner = Partner::where('user_id', $user->id)->first();
        
        if (!$partner) {
            return response()->json(['success' => false, 'error' => 'Partner not found'], 404);
        }
        
        $amountAed = (float)$request->amount;
        
        // Проверяем баланс
        if ($amountAed > $partner->balance_aed) {
            return response()->json([
                'success' => false,
                'error' => 'Insufficient balance',
            ], 400);
        }
        
        // Проверяем подключение Stripe
        if (!$partner->stripe_account_id) {
            return response()->json([
                'success' => false,
                'error' => 'Please connect your Stripe account first',
            ], 400);
        }
        
        try {
            $withdrawal = $partner->withdraw($amountAed);
            
            // Обрабатываем вывод асинхронно
            dispatch(function() use ($withdrawal) {
                $this->payoutService->processWithdrawal($withdrawal);
            });
            
            return response()->json([
                'success' => true,
                'message' => 'Withdrawal request submitted',
                'result' => [
                    'withdrawal_id' => $withdrawal->id,
                    'amount_aed' => $withdrawal->amount_aed,
                    'status' => $withdrawal->status,
                ],
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Получить историю выводов
     */
    public function getWithdrawals(): JsonResponse
    {
        $user = Auth::user();
        $partner = Partner::where('user_id', $user->id)->first();
        
        if (!$partner) {
            return response()->json(['success' => false, 'error' => 'Partner not found'], 404);
        }
        
        $withdrawals = $partner->withdrawals()
            ->orderBy('requested_at', 'desc')
            ->paginate(20);
        
        return response()->json([
            'success' => true,
            'result' => $withdrawals,
        ]);
    }

    /**
     * Создать нового партнёра (только для менеджеров)
     */
    public function createSubPartner(Request $request): JsonResponse
    {
        $user = Auth::user();
        
        // Проверяем, что пользователь - партнёр (type = 4) или менеджер (type = 3)
        if (!in_array($user->type, [3, 4])) {
            return response()->json([
                'success' => false,
                'error' => 'Access denied. Partner role required.',
            ], 403);
        }
        
        $managerPartner = $user->getOrCreatePartnerProfile();
        
        // Проверяем, что это менеджер
        if (!$managerPartner->isManager()) {
            return response()->json([
                'success' => false,
                'error' => 'Only managers can create sub-partners',
            ], 403);
        }
        
        // ✅ Получаем Manager record из старой системы для manager_id
        $manager = $user->managerProfile;
        if (!$manager) {
            return response()->json([
                'success' => false,
                'error' => 'Manager profile not found. Please contact administrator.',
            ], 404);
        }
        
        // Валидация
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email|unique:partners,email',
            'phone' => 'nullable|string|max:20',
            'description' => 'nullable|string|max:1000',
        ]);
        
        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }
        
        try {
            // Генерируем пароль
            $password = Str::random(12) . rand(10, 99) . '!';
            
            // ✅ Приводим email к lowercase для консистентности с логином
            $email = strtolower($request->email);
            
            // Создаём пользователя
            $partnerUser = User::create([
                'name' => $request->name,
                'email' => $email, // ✅ Используем lowercase email
                'phone' => $request->phone,
                'password' => Hash::make($password),
                'type' => \App\Enums\Users\Type::Partner->value, // Type 4 - Partner
                'partner_level' => Level::Partner->value, // Level 2 - обычный партнёр
                'status' => 1, // Active
                'verification_status' => 1, // Verified
                'email_verified_at' => now(), // Автоматически верифицируем
            ]);
            
            // Создаём профиль партнёра
            $partner = Partner::create([
                'user_id' => $partnerUser->id,
                'partner_id' => Partner::generatePartnerId(),
                'name' => $request->name,
                'email' => $email, // ✅ Используем lowercase email
                'phone' => $request->phone,
                'description' => $request->description,
                'manager_id' => $manager->id, // ✅ ID из таблицы managers (не partners)
                'partner_level' => Level::Partner->value,
                'reward_type' => Partner::REWARD_TYPE_PERCENTAGE,
                'reward_value' => 5.00, // 5% по умолчанию
                'min_payout' => 100.00,
                'is_active' => true,
                'auto_approve' => true,
                'balance_aed' => 0.00,
                'total_earned_aed' => 0.00,
                'total_withdrawn_aed' => 0.00,
            ]);
            
            // ✅ Обновляем статистику менеджера
            $manager->updateStats();
            
            return response()->json([
                'success' => true,
                'message' => 'Partner created successfully',
                'result' => [
                    'partner' => [
                        'id' => $partner->id,
                        'partner_id' => $partner->partner_id,
                        'name' => $partner->name,
                        'email' => $partner->email,
                        'phone' => $partner->phone,
                        'referral_link' => $partner->getMobileReferralLink(),
                    ],
                    'credentials' => [
                        'email' => $partnerUser->email,
                        'password' => $password,
                        'login_info' => "Email: {$partnerUser->email}\nPassword: {$password}\n\nPlease save these credentials securely. The password cannot be recovered.",
                    ],
                ],
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Failed to create sub-partner', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => $user->id,
                'manager_id' => $manager->id ?? null,
            ]);
            
            return response()->json([
                'success' => false,
                'error' => 'Failed to create partner: ' . $e->getMessage(),
            ], 500);
        }
    }
}

