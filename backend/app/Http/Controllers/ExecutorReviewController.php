<?php

namespace App\Http\Controllers;

use App\Models\ExecutorReview;
use App\Models\Order;
use App\Models\User;
use App\Enums\Order\Status as OrderStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ExecutorReviewController extends Controller
{
    /**
     * Создать отзыв об исполнителе
     */
    public function store(Request $request, int $executor_id = null): JsonResponse
    {
        \Log::info('📝 ExecutorReviewController::store - начало', [
            'request_all' => $request->all(),
            'executor_id_param' => $executor_id,
        ]);
        
        // Если executor_id не передан в URL, берем из тела запроса
        if ($executor_id === null) {
            $executor_id = $request->input('executor_id');
        }
        
        \Log::info('📝 ExecutorReviewController::store - executor_id определён', [
            'executor_id' => $executor_id,
        ]);
        
        $validator = Validator::make($request->all(), [
            'order_id' => 'required|integer|exists:orders,id',
            'executor_id' => $executor_id === null ? 'required|integer|exists:users,id' : 'nullable',
            'rating' => 'required|integer|min:1|max:5',
            'quality_rating' => 'nullable|integer|min:1|max:5',
            'speed_rating' => 'nullable|integer|min:1|max:5', 
            'communication_rating' => 'nullable|integer|min:1|max:5',
            'text' => 'nullable|string|max:1000',
            'comment' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            \Log::error('❌ ExecutorReviewController::store - валидация не прошла', [
                'errors' => $validator->errors()->toArray(),
            ]);
            return response()->json([
                'success' => false,
                'error' => $validator->errors()->first(),
            ], 400);
        }
        
        \Log::info('✅ ExecutorReviewController::store - валидация пройдена');

        // Проверяем, что исполнитель существует
        $executor = User::find($executor_id);
        if (!$executor) {
            return response()->json([
                'success' => false,
                'error' => 'Executor not found',
            ], 404);
        }

        $user = auth()->user();
        $order = Order::find($request->order_id);

        // Проверяем, что пользователь является заказчиком этого заказа
        if ($order->author_id !== $user->id) {
            return response()->json([
                'success' => false,
                'error' => 'Only order author can leave a review',
            ], 403);
        }

        // Проверяем, что заказ готов для отзыва (статус InWork, AwaitingConfirmation, Closed или Completed)
        // InWork добавлен, так как заказчик может оставить отзыв сразу после завершения работы
        if ($order->status !== OrderStatus::InWork->value &&
            $order->status !== OrderStatus::AwaitingConfirmation->value && 
            $order->status !== OrderStatus::Closed->value && 
            $order->status !== OrderStatus::Completed->value) {
            return response()->json([
                'success' => false,
                'error' => 'Order must be in work, awaiting confirmation or completed to leave a review',
            ], 400);
        }

        // Проверяем, что отзыв еще не оставлен
        $existingReview = ExecutorReview::where('order_id', $request->order_id)
            ->where('author_id', $user->id)
            ->first();

        if ($existingReview) {
            return response()->json([
                'success' => false,
                'error' => 'Review already exists for this order',
            ], 400);
        }

        try {
            // Используем rating как основное поле (теперь оно обязательное)
            $rating = $request->rating;
            
            // 🔥 НОВАЯ ЛОГИКА: При публикации отзыва заказчиком меняем статус и архивируем заказ
            $oldStatus = $order->status;
            
            \Log::info('📝 ExecutorReviewController - перед изменением статуса', [
                'order_id' => $order->id,
                'current_status' => $order->status,
                'completed_by_customer' => $order->completed_by_customer,
                'completed_by_executor' => $order->completed_by_executor,
                'customer_archived' => $order->customer_archived,
                'executor_archived' => $order->executor_archived,
            ]);
            
            // Отмечаем что заказчик завершил заказ и архивируем для заказчика
            if (!$order->completed_by_customer) {
                $order->updateOrFail([
                    'completed_by_customer' => true,
                    'customer_completed_at' => now(),
                    'customer_archived' => true, // ✅ Архивируем для заказчика
                ]);
                
                // Меняем статус на AwaitingConfirmation (ждем отзыва от исполнителя)
                $order->updateOrFail([
                    'status' => OrderStatus::AwaitingConfirmation->value,
                ]);
                
                \Log::info('📝 ExecutorReviewController - статус изменен на AwaitingConfirmation', [
                    'order_id' => $order->id,
                    'new_status' => OrderStatus::AwaitingConfirmation->value,
                ]);
            }
            
            $review = ExecutorReview::create([
                'order_id' => $request->order_id,
                'author_id' => $user->id,
                'customer_id' => $user->id,
                'executor_id' => $executor_id,
                'rating' => $rating,
                'quality_rating' => $request->quality_rating ?: 0,
                'speed_rating' => $request->speed_rating ?: 0,
                'communication_rating' => $request->communication_rating ?: 0,
                'text' => $request->text ?: $request->comment,
                'comment' => $request->comment,
            ]);

            // Пересчитываем рейтинг исполнителя
            ExecutorReview::recalculateExecutorRating($executor_id);
            
            // Также пересчитываем общий рейтинг исполнителя
            $executor->recalculateOverallRating();

            // Проверяем, оставил ли исполнитель уже отзыв о заказчике
            $customerReviewExists = \App\Models\CustomerReview::where('order_id', $order->id)
                ->where('executor_id', $order->executor_id)
                ->where('customer_id', $order->author_id)
                ->exists();

            \Log::info('📝 ExecutorReviewController - проверка отзыва исполнителя', [
                'order_id' => $order->id,
                'customerReviewExists' => $customerReviewExists,
                'executor_id' => $order->executor_id,
                'customer_id' => $order->author_id,
            ]);

            // Если исполнитель УЖЕ оставил отзыв - завершаем заказ полностью
            if ($customerReviewExists) {
                \Log::info('📝 ExecutorReviewController - исполнитель УЖЕ оставил отзыв, завершаем заказ', [
                    'order_id' => $order->id,
                ]);
                
                $order->updateOrFail([
                    'status' => OrderStatus::Completed->value,
                    'completed_by_executor' => true,
                    'executor_completed_at' => $order->executor_completed_at ?: now(),
                    'executor_archived' => true, // ✅ Архивируем для обеих сторон
                ]);
            } else {
                // Отправляем уведомление исполнителю о завершении заказчиком
                if ($order->executor && $oldStatus !== OrderStatus::AwaitingConfirmation->value) {
                    $userLang = $order->executor->settings?->localization ?? 'en-US';
                    $lang = explode('-', $userLang)[0];
                    $currentLocale = \Illuminate\Support\Facades\App::getLocale();
                    \Illuminate\Support\Facades\App::setLocale($lang);

                    $title = __('notification.order_status.customer_completed_order.executor_title');
                    $message = __('notification.order_status.customer_completed_order.executor_message_pending', [
                        'order_title' => $order->title,
                        'customer_name' => $user->name
                    ]);

                    \Illuminate\Support\Facades\App::setLocale($currentLocale);

                    \App\Models\UserNotification::create([
                        'user_id' => $order->executor->id,
                        'data' => json_encode([
                            'type' => 'customer_completed_order',
                            'title' => $title,
                            'message' => $message,
                            'order_id' => $order->id,
                            'order_title' => $order->title,
                            'customer_id' => $user->id,
                            'customer_name' => $user->name,
                        ]),
                        'read_at' => null,
                    ]);
                }
            }

            return response()->json([
                'success' => true,
                'result' => $review,
            ]);
        } catch (\Exception $e) {
            \Log::error('Failed to create executor review: ' . $e->getMessage());
            \Log::error('Stack trace: ' . $e->getTraceAsString());
            return response()->json([
                'success' => false,
                'error' => 'Failed to create review: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Получить отзывы об исполнителе
     */
    public function index(Request $request, int $executorId): JsonResponse
    {
        $perPage = $request->get('per_page', 20);
        $page = $request->get('page', 1);

        $executor = User::find($executorId);
        if (!$executor) {
            return response()->json([
                'success' => false,
                'error' => 'Executor not found',
            ], 404);
        }

        $reviews = ExecutorReview::where('executor_id', $executorId)
            ->with(['customer:id,name,avatar', 'order:id,title', 'replies.author:id,name,avatar'])
            ->orderBy('created_at', 'desc')
            ->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'success' => true,
            'result' => [
                'executor' => [
                    'id' => $executor->id,
                    'name' => $executor->name,
                    'avatar' => $executor->avatar,
                    'executor_rating' => $executor->executor_rating,
                    'executor_reviews_count' => $executor->executor_reviews_count,
                    'executor_orders_count' => $executor->executor_orders_count,
                ],
                'reviews' => $reviews->items(),
                'pagination' => [
                    'current_page' => $reviews->currentPage(),
                    'per_page' => $reviews->perPage(),
                    'total_items' => $reviews->total(),
                    'total_pages' => $reviews->lastPage(),
                ],
            ],
        ]);
    }

    /**
     * Получить детали отзыва
     */
    public function show(int $reviewId): JsonResponse
    {
        $review = ExecutorReview::with(['customer:id,name,avatar', 'executor:id,name,avatar', 'order:id,title'])
            ->find($reviewId);

        if (!$review) {
            return response()->json([
                'success' => false,
                'error' => 'Review not found',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'result' => $review,
        ]);
    }

    /**
     * Проверить, может ли пользователь оставить отзыв для данного заказа
     */
    public function canReview(Request $request, int $orderId): JsonResponse
    {
        $user = auth()->user();
        $order = Order::find($orderId);

        if (!$order) {
            return response()->json([
                'success' => false,
                'error' => 'Order not found',
            ], 404);
        }

        $canReview = $order->author_id === $user->id 
            && ($order->status === OrderStatus::AwaitingConfirmation->value || 
                $order->status === OrderStatus::Closed->value || 
                $order->status === OrderStatus::Completed->value)
            && !ExecutorReview::where('order_id', $orderId)
                ->where('author_id', $user->id)
                ->exists();

        return response()->json([
            'success' => true,
            'result' => [
                'can_review' => $canReview,
                'order_status' => $order->status,
                'is_author' => $order->author_id === $user->id,
                'review_exists' => ExecutorReview::where('order_id', $orderId)
                    ->where('author_id', $user->id)
                    ->exists(),
            ],
        ]);
    }

    /**
     * Проверяет, оставили ли оба пользователя отзывы, и завершает заказ если да
     */
    private function checkAndCompleteOrderIfBothReviewsExist(int $orderId): void
    {
        $order = \App\Models\Order::find($orderId);
        if (!$order) {
            return;
        }

        // Проверяем, что заказ в статусе AwaitingConfirmation
        if ($order->status !== \App\Enums\Order\Status::AwaitingConfirmation->value) {
            return;
        }

        // Проверяем наличие отзыва заказчика об исполнителе
        $executorReviewExists = ExecutorReview::where('order_id', $orderId)
            ->where('customer_id', $order->author_id)
            ->where('executor_id', $order->executor_id)
            ->exists();

        // Проверяем наличие отзыва исполнителя о заказчике
        $customerReviewExists = \App\Models\CustomerReview::where('order_id', $orderId)
            ->where('executor_id', $order->executor_id)
            ->where('customer_id', $order->author_id)
            ->exists();

        // Если оба отзыва существуют - завершаем заказ
        if ($executorReviewExists && $customerReviewExists) {
            $oldStatus = $order->status;
            
            // ⚠️ ВАЖНО: НЕ архивируем для исполнителя здесь!
            // Исполнитель еще НЕ оставил отзыв, поэтому заказ должен остаться у него в "In Work"
            // Архивация для исполнителя произойдет в CustomerReviewController, когда он оставит отзыв
            $order->updateOrFail([
                'status' => \App\Enums\Order\Status::Completed->value,
                'completed_by_executor' => true,
                'completed_by_customer' => true,
                'executor_completed_at' => $order->executor_completed_at ?: now(),
                'customer_completed_at' => $order->customer_completed_at ?: now(),
                // executor_archived НЕ устанавливаем здесь!
            ]);

            // Отправляем уведомление о смене статуса
            $notificationService = app(\App\Services\OrderStatusNotificationService::class);
            $notificationService->sendOrderStatusNotification($order, $oldStatus, \App\Enums\Order\Status::Completed->value);
        }
    }


}