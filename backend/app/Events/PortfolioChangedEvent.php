<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * 🔄 Real-time обновление портфолио
 * 
 * Dispatches when:
 * - User creates portfolio (action = 'created')
 * - User deletes portfolio (action = 'deleted')
 * - User updates portfolio (action = 'updated')
 * 
 * Frontend автоматически обновит:
 * - MainWorker (обводка шага 2)
 * - MyOrderCard (дисклеймер про портфолио)
 * - Счётчик портфолио
 */
class PortfolioChangedEvent implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $userId;
    public $portfolioCount;
    public $action;
    public $portfolioId;

    /**
     * Create a new event instance.
     *
     * @param array $data
     */
    public function __construct(array $data)
    {
        $this->userId = $data['user_id'];
        $this->portfolioCount = $data['portfolio_count'];
        $this->action = $data['action']; // 'created', 'deleted', 'updated'
        $this->portfolioId = $data['portfolio_id'] ?? null;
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
        return 'portfolio.changed';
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
            'portfolio_count' => $this->portfolioCount,
            'action' => $this->action,
            'portfolio_id' => $this->portfolioId,
            'timestamp' => now()->toIso8601String(),
        ];
    }
}

