<?php
// app/Http/Controllers/SubscriptionController.php

namespace App\Http\Controllers;

use App\Events\SubscriptionChangedEvent;
use App\Models\Tariff;
use App\Services\SubscriptionTransactionService;
use App\Services\WalletService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Cashier\Cashier;

class SubscriptionController extends Controller
{
    // Получение списка всех подписок
    public function index(Request $request)
    {
        $query = Tariff::where('is_active', true);
        
        // Фильтрация по категории (work_direction_id)
        if ($request->has('work_direction_id')) {
            $query->where('work_direction_id', $request->work_direction_id);
        }
        
        $subscriptions = $query->with('workDirection')->get();

        return response()->json([
            'success' => true,
            'subscriptions' => $subscriptions
        ]);
    }

    public function mySubscription(Request $request)
    {
        $user = $request->user();
        $tariff = $user->currentTariff();

        // Теперь у всех пользователей всегда есть тариф (минимум Free)
        // поэтому не возвращаем 404
        $subscription = null;
        if ($user->subscribed()) {
            $subscription = $user->subscription();
        }

        $nextTariff = $user->next_tariff_id ? Tariff::find($user->next_tariff_id) : null;

        return response()->json([
            'success' => true,
            'subscription' => $subscription,
            'tariff' => $tariff ? [
                'id' => $tariff->id,
                'name' => $tariff->name,
                'price' => $tariff->price,
                'duration_days' => $tariff->duration_days,
                // ⚠️ НОВЫЕ ПОЛЯ
                'max_leads' => $tariff->max_leads,
                'max_response_slots' => $tariff->max_response_slots,
                'is_active' => $tariff->is_active,
            ] : null,
            'subscription_started_at' => $user->subscription_started_at,
            'subscription_ends_at' => $user->subscription_ends_at,
            'is_active' => $user->hasActiveSubscription(),
            'days_until_expiration' => $user->getDaysUntilSubscriptionExpires(),
            // ⚠️ НОВАЯ ЛОГИКА: Информация об использовании лимитов
            'used_leads_count' => $user->used_leads_count,
            'available_leads' => $user->getAvailableLeads(),
            'active_response_slots' => $user->getActiveResponseSlotsCount(),
            'available_response_slots' => $user->getAvailableResponseSlots(),
            // Старые поля для обратной совместимости (deprecated)
            'used_orders_count' => $user->used_leads_count, // deprecated: use used_leads_count
            'used_contacts_count' => $user->used_contacts_count,
            'remaining_orders' => $user->getAvailableLeads(), // deprecated: use available_leads
            'remaining_contacts' => $tariff ? $user->getAvailableResponseSlots() : 0, // deprecated: use available_response_slots
            // Информация о следующей подписке
            'next_tariff' => $nextTariff,
            'next_subscription_starts_at' => $user->next_subscription_starts_at,
            'next_subscription_ends_at' => $user->next_subscription_ends_at,
        ]);
    }

    // Создание ссылки на оплату подписки
    public function checkout(Request $request, Tariff $tariff)
    {
        $user = $request->user();
        
        // Для бесплатных тарифов активируем сразу без оплаты
        if ($tariff->price == 0 || $tariff->name === 'Free') {
            try {
                $user->activateSubscription($tariff);
                $user->refresh();
                
                // 🔄 Real-time: Отправляем WebSocket событие об изменении подписки
                event(new SubscriptionChangedEvent([
                    'user_id' => $user->id,
                    'is_active' => true,
                    'tariff_id' => $tariff->id,
                    'subscription_ends_at' => $user->subscription_ends_at?->toIso8601String(),
                ]));

                \Log::info('📡 WebSocket: Subscription activated (free)', [
                    'user_id' => $user->id,
                    'tariff_id' => $tariff->id,
                ]);
                
                return response()->json([
                    'success' => true,
                    'is_free' => true,
                    'message' => 'Subscription successfully activated',
                    'subscription' => [
                        'tariff_name' => $tariff->name,
                        'start_date' => $user->subscription_started_at,
                        'end_date' => $user->subscription_ends_at,
                    ]
                ]);
            } catch (\Exception $e) {
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to activate free subscription: ' . $e->getMessage()
                ], 500);
            }
        }

        // Для платных тарифов создаем одноразовый платеж
        try {
            // Создаем Stripe Checkout Session для одноразового платежа
            // Используем env переменные для success/cancel URL, чтобы они были доступны из WebView
            $successUrl = env('APP_URL_SUBSCRIPTION_SUCCESS', route('subscription.success')) . '?session_id={CHECKOUT_SESSION_ID}&tariff_id=' . $tariff->id;
            $cancelUrl = env('APP_URL_SUBSCRIPTION_CANCEL', route('subscription.cancel'));
            
            $payload = [
                'mode' => 'payment',
                'payment_method_types' => ['card'],
                'success_url' => $successUrl,
                'cancel_url' => $cancelUrl,
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'aed',
                        'product_data' => [
                            'name' => $tariff->name,
                            'description' => __('notification.subscription_description', ['days' => $tariff->duration_days]),
                        ],
                        'unit_amount' => $tariff->price * 100, // в центах
                    ],
                    'quantity' => 1,
                ]],
                'metadata' => [
                    'subscription_purchase' => true,
                    'tariff_id' => (string) $tariff->id,
                    'user_id' => (string) $user->id,
                    'duration_days' => (string) $tariff->duration_days,
                ],
            ];

            // Добавляем customer если возможно
            $customerId = $user->stripe_id ?? null;
            if (empty($customerId)) {
                try {
                    if (method_exists($user, 'createOrGetStripeCustomer')) {
                        $user->createOrGetStripeCustomer();
                        $customerId = $user->stripe_id;
                    }
                } catch (\Throwable $e) {
                    $customerId = null;
                }
            }
            if (!empty($customerId)) {
                $payload['customer'] = $customerId;
            }

            // Создаём Checkout Session
            $session = \Laravel\Cashier\Cashier::stripe()->checkout->sessions->create($payload);

            \Log::info('Stripe Checkout Session created', [
                'session_id' => $session->id,
                'checkout_url' => $session->url,
                'success_url' => $payload['success_url'],
                'cancel_url' => $payload['cancel_url'],
                'tariff_id' => $tariff->id,
                'user_id' => $user->id
            ]);

            return response()->json([
                'success' => true,
                'checkout_url' => $session->url,
                'is_free' => false
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create payment session. Please try again or contact support.'
            ], 500);
        }
    }

    // Отмена подписки
    public function unsubscribe(Request $request)
    {
        $user = $request->user();

        // Проверяем есть ли активная подписка (простая или Stripe)
        $hasStripeSubscription = $user->subscribed();
        $hasSimpleSubscription = $user->hasActiveSubscription();

        if (!$hasStripeSubscription && !$hasSimpleSubscription) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have an active subscription to cancel'
            ], 404);
        }

        try {
            // Если есть Stripe подписка - отменяем ее
            if ($hasStripeSubscription) {
                $subscription = $user->subscription('default');
                $subscription->cancel();
            }

            // Для простых подписок - планируем переход на Free после истечения текущей
            if ($hasSimpleSubscription) {
                $freeTariff = Tariff::where('name', 'Free')->first();
                if ($freeTariff) {
                    // Устанавливаем Free тариф как следующий
                    $user->update([
                        'next_tariff_id' => $freeTariff->id,
                        'next_subscription_starts_at' => $user->subscription_ends_at,
                        'next_subscription_ends_at' => null, // Free тариф бессрочный
                    ]);
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Subscription will be cancelled at the end of the current period. You will be switched to the Free plan.'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'An error occurred while cancelling the subscription. Please contact support.'
            ], 500);
        }
    }

    // Метод для успешной оплаты
    public function success(Request $request)
    {
        \Log::info('SubscriptionController@success called', [
            'all_params' => $request->all(),
            'session_id' => $request->get('session_id'),
            'tariff_id' => $request->get('tariff_id'),
            'url' => $request->fullUrl()
        ]);

        $sessionId = $request->get('session_id');
        $tariffId = $request->get('tariff_id');
        
        if (!$sessionId || !$tariffId) {
            \Log::error('SubscriptionController@success: Missing parameters', [
                'session_id' => $sessionId,
                'tariff_id' => $tariffId
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Insufficient data to activate subscription'
            ], 400);
        }

        try {
            // Получаем информацию о сессии из Stripe
            $session = \Laravel\Cashier\Cashier::stripe()->checkout->sessions->retrieve($sessionId);
            
            // Проверяем, что платеж успешен
            if ($session->payment_status !== 'paid') {
                return response()->json([
                    'success' => false,
                    'message' => 'Payment was not completed'
                ], 400);
            }

            // Получаем тариф и пользователя из метаданных Stripe
            $tariff = Tariff::findOrFail($tariffId);
            
            // Получаем user_id из метаданных сессии Stripe
            $userId = $session->metadata->user_id ?? null;
            if (!$userId) {
                \Log::error('SubscriptionController@success: No user_id in session metadata', [
                    'session_metadata' => $session->metadata ?? 'null'
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to identify user'
                ], 400);
            }
            
            $user = \App\Models\User::find($userId);
            if (!$user) {
                \Log::error('SubscriptionController@success: User not found', [
                    'user_id' => $userId
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'User not found'
                ], 404);
            }

            \Log::info('SubscriptionController@success: Activating subscription', [
                'user_id' => $user->id,
                'user_email' => $user->email,
                'tariff_id' => $tariff->id,
                'tariff_name' => $tariff->name,
                'tariff_price' => $tariff->price,
                'session_payment_status' => $session->payment_status
            ]);

            // Активируем подписку
            $user->activateSubscription($tariff);

            \Log::info('SubscriptionController@success: Subscription activated', [
                'user_id' => $user->id,
                'current_tariff_id' => $user->current_tariff_id,
                'subscription_started_at' => $user->subscription_started_at,
                'subscription_ends_at' => $user->subscription_ends_at
            ]);

            // 🔄 Real-time: Отправляем WebSocket событие об изменении подписки
            event(new SubscriptionChangedEvent([
                'user_id' => $user->id,
                'is_active' => true,
                'tariff_id' => $tariff->id,
                'subscription_ends_at' => $user->subscription_ends_at?->toIso8601String(),
            ]));

            \Log::info('📡 WebSocket: Subscription activated (paid)', [
                'user_id' => $user->id,
                'tariff_id' => $tariff->id,
            ]);

            // Записываем транзакцию в историю платежей
            $transactionService = new SubscriptionTransactionService();
            $paymentIntentId = $session->payment_intent ?? null;
            
            // Создаем запись в новой системе транзакций
            $transaction = $transactionService->recordSubscriptionPayment(
                $user, 
                $tariff, 
                $sessionId, 
                $paymentIntentId
            );

            // Создаем запись в старой системе (для совместимости)
            $transactionService->recordLegacyTransaction($user, $tariff, $sessionId);

            \Log::info('SubscriptionController@success: Success response', [
                'transaction_id' => $transaction->id,
                'user_id' => $user->id,
                'tariff_id' => $tariff->id
            ]);

            // Возвращаем HTML-ответ с редиректом для мобильного приложения
            return response()->view('subscription.success', [
                'success' => true,
                'message' => 'Subscription successfully activated',
                'tariff' => $tariff,
                'session_id' => $sessionId,
                'transaction_id' => $transaction->id
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error activating subscription: ' . $e->getMessage()
            ], 500);
        }
    }

    // Метод для отмены оплаты
    public function cancel(Request $request)
    {
        \Log::info('SubscriptionController@cancel called', [
            'all_params' => $request->all(),
            'url' => $request->fullUrl()
        ]);

        return response()->view('subscription.cancel', [
            'success' => false,
            'message' => 'Payment cancelled'
        ]);
    }

    /**
     * Оплата подписки из кошелька
     */
    public function payFromWallet(Request $request, Tariff $tariff)
    {
        $request->validate([
            'payment_method' => 'required|string|in:wallet',
        ]);

        $user = $request->user();
        $walletService = app(WalletService::class);
        $subscriptionService = app(SubscriptionTransactionService::class);

        try {
            // Для бесплатных тарифов не требуется оплата
            $isFree = $tariff->price == 0 || $tariff->name === 'Free';
            
            $transaction = null;
            
            if (!$isFree) {
                // Для платных тарифов - проверяем баланс и списываем средства
                // ✅ Баланс хранится в AED, не умножаем на 100
                $amount = (float) $tariff->price;

                // Проверяем достаточность средств
                if ($user->wallet_balance < $amount) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Insufficient wallet balance'
                    ], 400);
                }

                // Списываем средства с кошелька напрямую
                $balanceBefore = $user->wallet_balance;
                $user->wallet_balance -= $amount;
                $user->save();
                
                // Создаем транзакцию
                $transaction = \App\Models\WalletTransaction::create([
                    'user_id' => $user->id,
                    'type' => 'subscription_payment',
                    'amount' => $amount,
                    'balance_before' => $balanceBefore,
                    'balance_after' => $user->wallet_balance,
                    'currency' => $user->wallet_currency ?? 'aed',
                    'meta' => [
                        'tariff_id' => $tariff->id,
                        'tariff_name' => $tariff->name,
                        'duration_days' => $tariff->duration_days,
                        'payment_method' => 'wallet'
                    ]
                ]);
            }

            // Активируем подписку через метод модели (с учетом активной подписки)
            $user->activateSubscription($tariff);
            
            // Обновляем пользователя чтобы получить актуальные данные
            $user->refresh();

            // 🔄 Real-time: Отправляем WebSocket событие об изменении подписки
            event(new SubscriptionChangedEvent([
                'user_id' => $user->id,
                'is_active' => true,
                'tariff_id' => $tariff->id,
                'subscription_ends_at' => $user->subscription_ends_at?->toIso8601String(),
            ]));

            \Log::info('📡 WebSocket: Subscription activated (wallet)', [
                'user_id' => $user->id,
                'tariff_id' => $tariff->id,
            ]);

            $response = [
                'success' => true,
                'message' => 'Subscription successfully activated',
                'new_balance' => $user->wallet_balance,
                'subscription' => [
                    'tariff_name' => $tariff->name,
                    'start_date' => $user->subscription_started_at,
                    'end_date' => $user->subscription_ends_at,
                    'starts_immediately' => $user->subscription_started_at ? $user->subscription_started_at->equalTo(now()) : true,
                    'days_until_start' => ($user->subscription_started_at && $user->subscription_started_at->equalTo(now())) ? 0 : ($user->subscription_started_at ? now()->diffInDays($user->subscription_started_at, false) : 0)
                ]
            ];
            
            // Добавляем transaction_id только если была транзакция
            if ($transaction) {
                $response['transaction_id'] = $transaction->id;
            }
            
            return response()->json($response);

        } catch (\Exception $e) {
            \Log::error('Wallet subscription payment error', [
                'user_id' => $user->id,
                'tariff_id' => $tariff->id,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Error processing wallet payment: ' . $e->getMessage()
            ], 500);
        }
    }
}
