<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use App\Models\UserNotification;
use App\Models\UserSettings;
use App\Enums\Order\Status;
use App\Enums\Users\Type;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\App;

class OrderStatusNotificationService
{
    /**
     * Get user's preferred language
     */
    private function getUserLanguage(User $user): string
    {
        $settings = UserSettings::where('user_id', $user->id)->first();
        $locale = $settings?->localization ?? 'en-US';
        
        // Extract language code (e.g., 'en' from 'en-US')
        $lang = explode('-', $locale);
        $language = $lang[0];
        
        // Log for debugging
        Log::info('User language determined', [
            'user_id' => $user->id,
            'locale' => $locale,
            'language' => $language,
            'settings_exists' => $settings !== null
        ]);
        
        return $language;
    }
    /**
     * Отправить уведомление о смене статуса заказа
     * 
     * @param Order $order
     * @param int|null $oldStatus
     * @param int $newStatus
     * @return void
     */
    public function sendOrderStatusNotification(Order $order, ?int $oldStatus, int $newStatus): void
    {
        try {
            // Определяем, кому отправлять уведомление
            $recipients = $this->getNotificationRecipients($order, $oldStatus, $newStatus);
            
            foreach ($recipients as $recipient) {
                $notificationData = $this->buildNotificationData($order, $oldStatus, $newStatus, $recipient);
                
                if ($notificationData) {
                    UserNotification::create([
                        'user_id' => $recipient->id,
                        'data' => json_encode($notificationData),
                        'read_at' => null,
                    ]);
                }
            }
            
            Log::info('Order status notification sent', [
                'order_id' => $order->id,
                'old_status' => $oldStatus,
                'new_status' => $newStatus,
                'recipients_count' => count($recipients)
            ]);
            
        } catch (\Exception $e) {
            Log::error('Failed to send order status notification', [
                'order_id' => $order->id,
                'old_status' => $oldStatus,
                'new_status' => $newStatus,
                'error' => $e->getMessage()
            ]);
        }
    }
    
    /**
     * Определить получателей уведомления
     * 
     * @param Order $order
     * @param int|null $oldStatus
     * @param int $newStatus
     * @return array
     */
    private function getNotificationRecipients(Order $order, ?int $oldStatus, int $newStatus): array
    {
        $recipients = [];
        
        // Всегда уведомляем автора заказа (заказчика)
        if ($order->author) {
            $recipients[] = $order->author;
        }
        
        // Уведомляем исполнителя, если он назначен
        if ($order->executor && $order->executor->id !== $order->author_id) {
            $recipients[] = $order->executor;
        }
        
        return $recipients;
    }
    
    /**
     * Построить данные уведомления
     * 
     * @param Order $order
     * @param int|null $oldStatus
     * @param int $newStatus
     * @param User $recipient
     * @return array|null
     */
    private function buildNotificationData(Order $order, ?int $oldStatus, int $newStatus, User $recipient): ?array
    {
        // Set user's language temporarily
        $userLang = $this->getUserLanguage($recipient);
        $currentLocale = App::getLocale();
        App::setLocale($userLang);

        $statusMessages = $this->getStatusMessages($newStatus, $recipient->type);
        
        if (!$statusMessages) {
            App::setLocale($currentLocale);
            return null;
        }

        $data = [
            'type' => 'order_status_changed',
            'title' => $statusMessages['title'],
            'message' => $statusMessages['message'],
            'order_id' => $order->id,
            'order_title' => $order->title,
            'old_status' => $oldStatus,
            'new_status' => $newStatus,
            'status_name' => $this->getStatusName($newStatus),
            'created_at' => now()->format('Y-m-d H:i:s'),
        ];

        // Restore original locale
        App::setLocale($currentLocale);
        
        return $data;
    }
    
    /**
     * Получить сообщения для статуса
     * 
     * @param int $status
     * @param int $userType
     * @return array|null
     */
    private function getStatusMessages(int $status, int $userType): ?array
    {
        $isCustomer = $userType === Type::Customer->value;
        $roleKey = $isCustomer ? 'customer' : 'executor';
        
        return match($status) {
            Status::SearchExecutor->value => [
                'title' => __("notification.order_status.search_executor.{$roleKey}_title"),
                'message' => __("notification.order_status.search_executor.{$roleKey}_message")
            ],
            Status::SelectingExecutor->value => [
                'title' => __("notification.order_status.selecting_executor.{$roleKey}_title"),
                'message' => __("notification.order_status.selecting_executor.{$roleKey}_message")
            ],
            Status::ExecutorSelected->value => [
                'title' => __("notification.order_status.executor_selected.{$roleKey}_title"),
                'message' => __("notification.order_status.executor_selected.{$roleKey}_message")
            ],
            Status::InWork->value => [
                'title' => __("notification.order_status.in_work.{$roleKey}_title"),
                'message' => __("notification.order_status.in_work.{$roleKey}_message")
            ],
            Status::AwaitingConfirmation->value => [
                'title' => __("notification.order_status.awaiting_confirmation.{$roleKey}_title"),
                'message' => __("notification.order_status.awaiting_confirmation.{$roleKey}_message")
            ],
            Status::Closed->value => [
                'title' => __("notification.order_status.closed.{$roleKey}_title"),
                'message' => __("notification.order_status.closed.{$roleKey}_message")
            ],
            Status::Rejected->value => [
                'title' => __("notification.order_status.rejected.{$roleKey}_title"),
                'message' => __("notification.order_status.rejected.{$roleKey}_message")
            ],
            Status::Cancelled->value => [
                'title' => __("notification.order_status.cancelled.{$roleKey}_title"),
                'message' => __("notification.order_status.cancelled.{$roleKey}_message")
            ],
            default => null
        };
    }
    
    /**
     * Получить название статуса (локализованное)
     * 
     * @param int $status
     * @return string
     */
    private function getStatusName(int $status): string
    {
        return Status::tryFrom($status)?->name ?? 'Unknown';
    }
}
