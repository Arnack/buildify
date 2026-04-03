<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
use App\Models\User;

class OnboardingCompletedEvent implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $user;
    public $onboardingData;

    /**
     * Create a new event instance.
     *
     * @param User $user
     */
    public function __construct(User $user)
    {
        $this->user = $user;
        $this->onboardingData = [
            'onboarding_completed' => true,
            'onboarding_completed_at' => $user->onboarding_completed_at?->toIso8601String(),
            'user_id' => $user->id,
        ];
    }

    /**
     * Get the channels the event should broadcast on.
     *
     * @return \Illuminate\Broadcasting\Channel|array
     */
    public function broadcastOn()
    {
        return new PrivateChannel('user.' . $this->user->id);
    }

    /**
     * Имя события для WebSocket
     * ✅ ИСПРАВЛЕНИЕ: Используем snake_case с точками для совместимости с другими событиями
     */
    public function broadcastAs()
    {
        return 'onboarding.completed';
    }

    /**
     * Данные для отправки
     */
    public function broadcastWith()
    {
        return $this->onboardingData;
    }
}

