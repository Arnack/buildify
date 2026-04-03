<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * 🔄 Real-time обновление подписки
 * 
 * Dispatches when:
 * - User purchases subscription
 * - Subscription expires
 * - User cancels subscription
 * - User changes tariff
 * 
 * Frontend автоматически обновит:
 * - MainWorker (обводка шага 3)
 * - MyOrderCard (дисклеймер про подписку)
 * - Subscription banners
 */
class SubscriptionChangedEvent implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $userId;
    public $isActive;
    public $tariffId;
    public $subscriptionEndsAt;

    /**
     * Create a new event instance.
     *
     * @param array $data
     */
    public function __construct(array $data)
    {
        $this->userId = $data['user_id'];
        $this->isActive = $data['is_active'];
        $this->tariffId = $data['tariff_id'] ?? null;
        $this->subscriptionEndsAt = $data['subscription_ends_at'] ?? null;
    }

    /**
     * Get the channels the event should broadcast on.
     *
     * @return Channel
     */
    public function broadcastOn()
    {
        return new PrivateChannel('user.' . $this->userId);
    }

    /**
     * The event's broadcast name.
     *
     * @return string
     */
    public function broadcastAs()
    {
        return 'subscription.changed';
    }
    
    /**
     * Get the data to broadcast.
     *
     * @return array
     */
    public function broadcastWith()
    {
        return [
            'user_id' => $this->userId,
            'is_active' => $this->isActive,
            'tariff_id' => $this->tariffId,
            'subscription_ends_at' => $this->subscriptionEndsAt,
            'timestamp' => now()->toIso8601String(),
        ];
    }
}

