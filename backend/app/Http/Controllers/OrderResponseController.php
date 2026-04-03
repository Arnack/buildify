<?php

namespace App\Http\Controllers;

use App\Enums\Order\ResponseStatus;
use App\Enums\Order\Status;
use App\Enums\Users\Type;
use App\Events\OnboardingCompletedEvent;
use App\Models\Order;
use App\Models\OrderResponse;
use App\Models\UserNotification;
use App\Services\ExecutorNotificationService;
use App\Services\SubscriptionService;
use App\Services\PushNotificationService;
use App\Services\WalletService;
use App\Services\WorkService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Throwable;

class OrderResponseController extends Controller
{
    /**
     * @param int $orderId
     * @return JsonResponse
     * @throws Throwable
     */
    public function index(int $orderId): JsonResponse
    {
        $order = Order::with(['orderResponses', 'orderResponses.executor'])
            ->findOrFail($orderId);

        $user = auth()->user();
        
        // Разрешаем доступ к ответам автору заказа или посреднику, который взял заказ в работу
        $hasAccess = ($user->id === $order->author_id) || 
                     ($user->type === Type::Mediator->value && $order->mediator_id === $user->id);
        
        throw_if(
            !$hasAccess,
            AccessDeniedHttpException::class,
            __('order.customer.responses_are_available_only_to_author')
        );

        return response()->json([
            'success' => true,
            'result' => $order->orderResponses->map(function (OrderResponse $orderResponse) {
                $user = $orderResponse->executor;
                $responseData = [
                    'id' => $orderResponse->id,
                    'status' => $orderResponse->status,
                    'user' => [
                        'id' => $user->id,
                        'avatar' => $user->avatar,
                        'name' => $user->name,
                        'type' => $user->type,
                        'rating' => $user->average_rating,
                        'reviews_count' => $user->reviews_count,
                    ],
                ];

                // Добавляем специфичную информацию в зависимости от типа пользователя
                if ($user->type === Type::Executor->value) {
                    $responseData['user']['orders_count'] = $user->executorOrders()->count();
                } elseif ($user->type === Type::Mediator->value) {
                    // Для посредников добавляем информацию о марже
                    $responseData['user']['mediator_margin_percentage'] = $user->mediator_margin_percentage;
                    $responseData['user']['mediator_fixed_fee'] = $user->mediator_fixed_fee;
                    $responseData['user']['mediator_agreed_price'] = $user->mediator_agreed_price;
                }

                // Сохраняем обратную совместимость
                $responseData['executor'] = $responseData['user'];

                return $responseData;
            }),
        ]);
    }

    /**
     * @param int $orderId
     * @return JsonResponse
     * @throws Throwable
     */
    public function store(int $orderId): JsonResponse
    {
        $user = auth()->user();
        
        // Разрешаем отклики как исполнителям, так и посредникам
        throw_if(
            !in_array($user->type, [Type::Executor->value, Type::Mediator->value]),
            AccessDeniedHttpException::class,
            __('order.executor.only_executor_and_mediator_can_store_response')
        );
        
        // Проверяем подписку и лимиты
        $subscriptionService = new SubscriptionService();
        $subscriptionCheck = $subscriptionService->canUserRespondToOrder($user);
        
        // Добавляем детальное логирование для отладки
        $currentTariff = $user->currentTariff();
        $isTestTariff = $currentTariff ? stripos($currentTariff->name, 'test') !== false : false;
        
        \Log::info('OrderResponse subscription check', [
            'user_id' => $user->id,
            'user_email' => $user->email,
            'current_tariff' => $currentTariff,
            'is_test_tariff' => $isTestTariff,
            'subscription_ends_at' => $user->subscription_ends_at,
            'has_active_subscription' => $user->hasActiveSubscription(),
            'has_active_paid_subscription' => $user->hasActivePaidSubscription(),
            'can_respond' => $subscriptionCheck['can_respond'],
            'message' => $subscriptionCheck['message']
        ]);
        
        throw_if(
            !$subscriptionCheck['can_respond'],
            AccessDeniedHttpException::class,
            $subscriptionCheck['message']
        );

        $order = Order::findOrFail($orderId);

        // Запрет отклика на заказы вне выбранных категорий только для исполнителей
        // Посредники могут откликаться на любые заказы
        if ($user->type === Type::Executor->value) {
            // Получаем все выбранные работы исполнителя
            $userWorks = $user->works()->get(['direction', 'type']);
            
            if ($userWorks->isEmpty()) {
                throw_if(
                    true,
                    AccessDeniedHttpException::class,
                    __('order.executor.category_not_available')
                );
            }
            
            // Преобразуем ключи в ID для сравнения
            $hasLicense = false;
            
            foreach ($userWorks as $work) {
                // Получаем ID направления работ по ключу
                $direction = WorkService::getDirectionByKey($work->direction);
                if ($direction && $direction->id == $order->work_direction) {
                    // Проверяем, выбрано ли все направление целиком
                    // NULL или type === direction означает все направление
                    if ($work->type === null || $work->type === $work->direction) {
                        $hasLicense = true;
                        break;
                    }
                    
                    // Или проверяем конкретный тип работ
                    if ($work->type) {
                        $workType = WorkService::getWorkTypeByKey($work->type);
                        if ($workType && $workType->id == $order->work_type) {
                            $hasLicense = true;
                            break;
                        }
                    }
                }
            }

            throw_if(
                !$hasLicense,
                AccessDeniedHttpException::class,
                __('order.executor.category_not_available')
            );
        }

        $result = OrderResponse::updateOrCreate([
            'order_id' => $orderId,
            'executor_id' => auth()->user()->id,
        ], [
            'status' => ResponseStatus::Sent->value,
        ]);
        
        // Обновляем updated_at у заказа для корректной работы логики "заказ обновлен после просмотра"
        if ($result instanceof OrderResponse) {
            $order->touch();
        }
        
        // 🎯 НОВОЕ: Отмечаем завершение онбординга при первом отклике
        // Это единственное условие для перехода на основной экран
        if ($result instanceof OrderResponse && !$user->onboarding_completed) {
            Log::info('📊 Onboarding check', [
                'user_id' => $user->id,
                'onboarding_completed_before' => $user->onboarding_completed,
                'is_first_response' => true,
            ]);

            $startTime = microtime(true);
            
            // Обновляем статус в БД
            $user->update([
                'onboarding_completed' => true,
                'onboarding_completed_at' => now(),
            ]);
            
            Log::info('🎉 Onboarding completed for user', [
                'user_id' => $user->id,
                'email' => $user->email,
                'order_id' => $orderId,
                'first_response_at' => now()->toIso8601String(),
            ]);

            // 🔥 КЛЮЧЕВОЕ ИЗМЕНЕНИЕ: Отправляем WebSocket событие
            event(new OnboardingCompletedEvent($user));
            
            $endTime = microtime(true);
            $duration = ($endTime - $startTime) * 1000; // в миллисекундах
            
            Log::info('📡 WebSocket event dispatched: OnboardingCompleted', [
                'user_id' => $user->id,
                'channel' => 'private-user.' . $user->id,
                'duration_ms' => round($duration, 2),
            ]);
        }

        // Отправляем уведомление заказчику о новом отклике
        if ($result instanceof OrderResponse && $order->author) {
            // Получаем язык пользователя для локализации
            $userLang = $order->author->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            // Определяем тип отклика (медиатор или исполнитель)
            $isMediatorResponse = $user->type === Type::Mediator->value;
            
            \Log::info('Creating notification for order response', [
                'user_id' => $user->id,
                'user_type' => $user->type,
                'user_name' => $user->name,
                'is_mediator' => $isMediatorResponse,
                'order_id' => $order->id,
                'order_author_id' => $order->author->id,
            ]);
            
            if ($isMediatorResponse) {
                // Специальное уведомление для отклика медиатора
                $title = __('notification.mediator_response.title');
                $message = __('notification.mediator_response.message', [
                    'mediator_name' => $user->name,
                    'order_title' => $order->title
                ]);
                $notificationType = 'mediator_response';
            } else {
                // Обычное уведомление для отклика исполнителя
                $title = __('notification.order_response.title');
                $message = __('notification.order_response.message', [
                    'executor_name' => $user->name,
                    'order_title' => $order->title
                ]);
                $notificationType = 'new_response';
            }

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            $notification = UserNotification::create([
                'user_id' => $order->author->id,
                'data' => json_encode([
                    'type' => $notificationType,
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'executor_id' => $user->id,
                    'executor_name' => $user->name,
                    'response_id' => $result->id,
                    'is_mediator' => $isMediatorResponse,
                ]),
                'read_at' => null,
            ]);
            
            \Log::info('Notification created', [
                'notification_id' => $notification->id,
                'notification_type' => $notificationType,
                'title' => $title,
                'message' => $message,
                'is_mediator' => $isMediatorResponse,
            ]);
            
            // Отправляем WebSocket уведомление заказчику
            broadcast(new \App\Events\UserNotificationEvent(
                $notificationType,
                $title,
                $message,
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'executor_id' => $user->id,
                    'executor_name' => $user->name,
                    'response_id' => $result->id,
                    'is_mediator' => $isMediatorResponse,
                ],
                $order->author->id
            ));
            
            \Log::info('WebSocket notification broadcasted');
            
            // НОВОЕ: Отправляем push-уведомление заказчику
            $pushService = app(PushNotificationService::class);
            $pushService->sendOrderResponseNotification($order, $user);
            
            \Log::info('Push notification sent');
        }

        return response()->json([
            'success' => $result instanceof OrderResponse,
        ]);
    }

    /**
     * @param int $orderId
     * @param int $responseId
     * @return JsonResponse
     * @throws Throwable
     */
    public function sendContact(int $orderId, int $responseId): JsonResponse
    {
        $orderResponse = OrderResponse::query()
            ->where('order_id', $orderId)
            ->where('id', $responseId)
            ->firstOrFail();

        $user = auth()->user();
        $order = $orderResponse->order;
        
        // Разрешаем отправку контактов автору заказа или посреднику, который взял заказ в работу
        $canSendContact = ($user->id === $order->author_id) || 
                          ($user->type === Type::Mediator->value && $order->mediator_id === $user->id);
        
        throw_if(
            !$canSendContact,
            AccessDeniedHttpException::class,
            __('order.customer.only_author_can_send_contact')
        );

        $result = $orderResponse->update([
            'status' => ResponseStatus::ContactOpenedByExecutor->value, // Сразу открываем контакты для обеих сторон
        ]);
        
        // Обновляем updated_at у заказа для корректной работы логики "заказ обновлен после просмотра"
        if ($result) {
            $order->touch();
            
            // ⚠️ НОВАЯ ЛОГИКА: Увеличиваем счетчик использованных лидов
            $executor = $orderResponse->executor;
            if ($executor) {
                $executor->increment('used_leads_count');
                
                \Log::info('Lead used', [
                    'executor_id' => $executor->id,
                    'order_id' => $order->id,
                    'used_leads_count' => $executor->used_leads_count,
                    'available_leads' => $executor->getAvailableLeads(),
                ]);
            }
        }

        // Отправляем уведомление исполнителю о получении контактов
        if ($result && $orderResponse->executor) {
            // Получаем язык пользователя для локализации
            $userLang = $orderResponse->executor->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.contacts_exchanged.title');
            $message = __('notification.contacts_exchanged.message', [
                'order_title' => $order->title
            ]);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $orderResponse->executor->id,
                'data' => json_encode([
                    'type' => 'contacts_exchanged',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление исполнителю
            broadcast(new \App\Events\UserNotificationEvent(
                'contacts_exchanged',
                $title,
                $message,
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ],
                $orderResponse->executor->id
            ));
        }

        return response()->json([
            'success' => $result,
        ]);
    }

    /**
     * @param int $orderId
     * @param int $responseId
     * @return JsonResponse
     * @throws Throwable
     */
    public function sendExecutorContact(int $orderId, int $responseId): JsonResponse
    {
        $orderResponse = OrderResponse::query()
            ->where('order_id', $orderId)
            ->where('id', $responseId)
            ->firstOrFail();

        throw_if(
            auth()->user()->id !== $orderResponse->executor_id,
            AccessDeniedHttpException::class,
            __('order.executor.only_executor_can_send_contact')
        );

        // Проверяем, что заказчик уже отправил свои контакты
        throw_if(
            $orderResponse->status < ResponseStatus::ContactReceived->value,
            AccessDeniedHttpException::class,
            __('order.executor.customer_must_send_contacts_first')
        );

        // Контакты уже открыты после отправки заказчиком, ничего не меняем
        $result = true;

        // Контакты уже обменены автоматически при отправке заказчиком
        // Этот метод оставлен для совместимости с фронтендом

        return response()->json([
            'success' => $result,
        ]);
    }

    /**
     * @param int $orderId
     * @param int $responseId
     * @return JsonResponse
     * @throws Throwable
     */
    public function select(int $orderId, int $responseId): JsonResponse
    {
        $orderResponse = OrderResponse::query()
            ->where('order_id', $orderId)
            ->where('id', $responseId)
            ->firstOrFail();

        $user = auth()->user();
        $order = $orderResponse->order;
        
        // Разрешаем выбор исполнителя автору заказа или посреднику, который взял заказ в работу
        $canSelect = ($user->id === $order->author_id) || 
                     ($user->type === Type::Mediator->value && $order->mediator_id === $user->id);
        
        throw_if(
            !$canSelect,
            AccessDeniedHttpException::class,
            __('order.customer.only_author_can_select_response')
        );

        DB::beginTransaction();
        try {

            throw_if(
                $order->executor_id !== null
                || $order->orderResponses()->where('status', ResponseStatus::OrderReceived->value)
                    ->where('executor_id', '!=', $orderResponse->executor_id)->exists(),
                AccessDeniedHttpException::class,
                __('order.executor.already_selected')
            );

            $orderResponse->updateOrFail([
                'status' => ResponseStatus::OrderReceived->value,
            ]);

            $oldStatus = $order->status;
            $order->updateOrFail([
                'status' => Status::InWork->value, // Сразу в работу, без промежуточного статуса
                'executor_id' => $orderResponse->executor_id,
            ]);

            // ✅ Получаем исполнителя из отклика
            $executor = $orderResponse->executor;

            // ⚠️ УДАЛЕНО: Больше НЕ увеличиваем счетчик заказов
            // Счетчик лидов увеличивается в методе sendContact() при получении контактов

            // Отправляем уведомление исполнителю о начале работы
            // Получаем язык пользователя для локализации
            $userLang = $executor->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.order_started_title');
            $message = __('notification.order_started_message', ['title' => $order->title]);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $executor->id,
                'data' => json_encode([
                    'type' => 'order_started',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $order->author->id,
                    'customer_name' => $order->author->name,
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление исполнителю
            broadcast(new \App\Events\UserNotificationEvent(
                'order_started',
                $title,
                $message,
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $order->author->id,
                    'customer_name' => $order->author->name,
                ],
                $executor->id
            ));

            // Создаем уведомление для автора заказа о том, что заказ взят в работу
            // Получаем язык пользователя для локализации
            $userLang = $order->author->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.order_taken_to_work_title');
            $message = __('notification.order_taken_to_work_message', ['title' => $order->title, 'executor_name' => $executor->name ?? 'Unknown']);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $order->author_id,
                'data' => json_encode([
                    'type' => 'order_taken_to_work',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'executor_id' => $executor->id,
                    'executor_name' => $executor->name ?? 'Unknown',
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление заказчику
            broadcast(new \App\Events\UserNotificationEvent(
                'order_taken_to_work',
                $title,
                $message,
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'executor_id' => $executor->id,
                    'executor_name' => $executor->name ?? 'Unknown',
                ],
                $order->author_id
            ));
            
            // НОВОЕ: Удерживаем средства в escrow
            if ($order->max_amount > 0 && $order->author) {
                try {
                    $walletService = app(WalletService::class);
                    // max_amount уже в AED, не умножаем на 100
                    $amount = $order->max_amount;
                    
                    $walletService->holdFunds($order->author, $amount, $order->id);
                    
                    $order->update([
                        'escrow_status' => 'held',
                        'payment_held' => $order->max_amount,
                    ]);
                } catch (\Exception $e) {
                    \Log::error('Failed to hold escrow funds', [
                        'order_id' => $order->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }
            
            // НОВОЕ: Отправляем push-уведомление исполнителю о выборе
            $pushService = app(PushNotificationService::class);
            $pushService->sendExecutorSelectedNotification($order, $executor);
            
            // Отправляем уведомление о смене статуса
            $statusNotificationService = app(\App\Services\OrderStatusNotificationService::class);
            $statusNotificationService->sendOrderStatusNotification($order, $oldStatus, Status::InWork->value);

            DB::commit();
            $result = true;
        } catch (Throwable) {
            DB::rollBack();
            $result = false;
        }

        return response()->json([
            'success' => $result,
        ]);
    }

    /**
     * @param int $orderId
     * @param int $responseId
     * @return JsonResponse
     * @throws Throwable
     */
    public function reject(int $orderId, int $responseId): JsonResponse
    {
        $orderResponse = OrderResponse::query()
            ->where('order_id', $orderId)
            ->where('id', $responseId)
            ->firstOrFail();

        $user = auth()->user();
        $order = $orderResponse->order;
        
        // Разрешаем отклонение ответа автору заказа или посреднику, который взял заказ в работу
        $canReject = ($user->id === $order->author_id) || 
                     ($user->type === Type::Mediator->value && $order->mediator_id === $user->id);
        
        throw_if(
            !$canReject,
            AccessDeniedHttpException::class,
            __('order.customer.only_author_can_reject_response')
        );

        DB::beginTransaction();
        try {

            // Если отклоняем выбранного исполнителя, возвращаем заказ к выбору исполнителя
            if (($order->status === Status::InWork->value || $order->status === Status::ExecutorSelected->value)
                && $orderResponse->executor_id === $order->executor_id) {
                $order->updateOrFail([
                    'status' => Status::SelectingExecutor->value,
                    'executor_id' => null,
                ]);

                // ⚠️ УДАЛЕНО: Больше НЕ уменьшаем счетчик заказов
                // Лиды НЕ возвращаются при отклонении
            }

            $orderResponse->updateOrFail([
                'status' => ResponseStatus::Rejected->value,
            ]);

            // Отправляем уведомление исполнителю об отклонении
            if ($orderResponse->executor) {
                // Получаем язык пользователя для локализации
                $userLang = $orderResponse->executor->settings?->localization ?? 'en-US';
                $lang = explode('-', $userLang)[0];
                $currentLocale = \Illuminate\Support\Facades\App::getLocale();
                \Illuminate\Support\Facades\App::setLocale($lang);

                $title = __('notification.response_rejected.title');
                $message = __('notification.response_rejected.message', ['order_title' => $order->title]);

                \Illuminate\Support\Facades\App::setLocale($currentLocale);

                UserNotification::create([
                    'user_id' => $orderResponse->executor->id,
                    'data' => json_encode([
                        'type' => 'response_rejected',
                        'title' => $title,
                        'message' => $message,
                        'order_id' => $order->id,
                        'order_title' => $order->title,
                        'customer_id' => $order->author->id,
                        'customer_name' => $order->author->name,
                    ]),
                    'read_at' => null,
                ]);
                
                // Отправляем WebSocket уведомление исполнителю
                broadcast(new \App\Events\UserNotificationEvent(
                    'response_rejected',
                    $title,
                    $message,
                    [
                        'order_id' => $order->id,
                        'order_title' => $order->title,
                        'customer_id' => $order->author->id,
                        'customer_name' => $order->author->name,
                    ],
                    $orderResponse->executor->id
                ));
            }

            DB::commit();
            $result = true;
        } catch (Throwable) {
            DB::rollBack();
            $result = false;
        }

        return response()->json([
            'success' => $result,
        ]);
    }

    /**
     * @param int $orderId
     * @param int $responseId
     * @return JsonResponse
     * @throws Throwable
     */
    public function revoke(int $orderId, int $responseId): JsonResponse
    {
        $order = Order::findOrFail($orderId);

        $orderResponse = OrderResponse::query()
            ->where('order_id', $orderId)
            ->where('id', $responseId)
            ->firstOrFail();

        throw_if(
            auth()->user()->id !== $orderResponse->executor_id,
            AccessDeniedHttpException::class,
            __('order.executor.only_executor_can_revoke_response')
        );

        DB::beginTransaction();
        try {
            if ($order->status === Status::ExecutorSelected->value
                && $orderResponse->executor_id === $order->executor_id
            ) {
                $order->updateOrFail([
                    'status' => Status::SelectingExecutor->value,
                    'executor_id' => null,
                ]);
            }

            // ✅ ИЗМЕНЕНО: Вместо удаления записи, меняем статус на "Deleted" (6)
            // Это позволяет отслеживать, что исполнитель отказался от заказа
            $orderResponse->updateOrFail([
                'status' => ResponseStatus::Deleted->value,
            ]);

            DB::commit();
            $result = true;
        } catch (Throwable) {
            DB::rollBack();
            $result = false;
        }

        return response()->json([
            'success' => $result,
        ]);
    }

    /**
     * @param int $orderId
     * @param int $responseId
     * @return JsonResponse
     * @throws Throwable
     */
    public function takeOnWork(int $orderId, int $responseId): JsonResponse
    {
        $user = auth()->user();
        
        // Проверяем подписку и лимиты
        $subscriptionService = new SubscriptionService();
        $subscriptionCheck = $subscriptionService->canUserTakeOrder($user);
        
        throw_if(
            !$subscriptionCheck['can_take'],
            AccessDeniedHttpException::class,
            $subscriptionCheck['message']
        );

        $order = Order::findOrFail($orderId);

        $orderResponse = OrderResponse::query()
            ->where('order_id', $orderId)
            ->where('id', $responseId)
            ->firstOrFail();

        throw_if(
            $user->id !== $orderResponse->executor_id,
            AccessDeniedHttpException::class,
            __('order.executor.only_executor_can_take_on_work')
        );

        throw_if(
            $order->executor_id === null || $orderResponse->executor_id !== $order->executor_id,
            AccessDeniedHttpException::class,
            __('order.executor.executor_not_selected_for_order')
        );

        // Метод takeOnWork больше не нужен - заказ автоматически начинается после выбора
        throw_if(
            true, // Всегда блокируем этот метод
            AccessDeniedHttpException::class,
            'This action is no longer available. Orders start automatically after executor selection.'
        );

        throw_if(
            $orderResponse->status !== ResponseStatus::OrderReceived->value,
            AccessDeniedHttpException::class,
            __('order.executor.response_not_in_order_received_status')
        );

        DB::beginTransaction();
        try {
            $oldStatus = $order->status;
            $order->updateOrFail([
                'status' => Status::InWork->value,
            ]);

            $orderResponse->updateOrFail([
                'status' => ResponseStatus::TakenIntoWork->value,
            ]);

            // Логика перенесена в метод select - заказ автоматически начинается после выбора исполнителя

            // Отправляем уведомление о смене статуса
            $notificationService = app(\App\Services\OrderStatusNotificationService::class);
            $notificationService->sendOrderStatusNotification($order, $oldStatus, Status::InWork->value);

            DB::commit();
            $result = true;
        } catch (Throwable) {
            DB::rollBack();
            $result = false;
        }

        return response()->json([
            'success' => $result,
        ]);
    }

    /**
     * Получить количество новых откликов на заказы пользователя
     */
    public function getNewResponsesCount(): JsonResponse
    {
        $user = auth()->user();
        
        // Только заказчики могут получать отклики
        if ($user->type !== Type::Customer->value) {
            return response()->json([
                'success' => true,
                'count' => 0
            ]);
        }

        // Считаем новые отклики на заказы пользователя
        $newResponsesCount = OrderResponse::whereHas('order', function ($query) use ($user) {
                $query->where('author_id', $user->id);
            })
            ->where('status', ResponseStatus::Sent->value) // Только новые отклики
            ->count();

        return response()->json([
            'success' => true,
            'count' => $newResponsesCount
        ]);
    }

    /**
     * 🧪 ТЕСТОВЫЙ МЕТОД: Удалить все отклики текущего пользователя
     * Используется только для тестирования функционала первого отклика
     * 
     * @return JsonResponse
     */
    public function deleteAllUserResponses(): JsonResponse
    {
        $user = auth()->user();
        
        // Только исполнители и медиаторы могут удалять свои отклики
        if (!in_array($user->type, [Type::Executor->value, Type::Mediator->value])) {
            return response()->json([
                'success' => false,
                'message' => 'Only executors and mediators can delete responses'
            ], 403);
        }

        try {
            // Удаляем все отклики пользователя
            $deletedCount = OrderResponse::where('executor_id', $user->id)->delete();
            
            \Log::info('🧪 TEST: All user responses deleted', [
                'user_id' => $user->id,
                'deleted_count' => $deletedCount,
            ]);

            return response()->json([
                'success' => true,
                'deleted_count' => $deletedCount,
                'message' => "Deleted {$deletedCount} response(s)"
            ]);
        } catch (\Exception $e) {
            \Log::error('Error deleting user responses', [
                'user_id' => $user->id,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to delete responses: ' . $e->getMessage()
            ], 500);
        }
    }
}
