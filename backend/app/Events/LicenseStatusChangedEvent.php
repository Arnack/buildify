<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * 🔄 Real-time обновление статуса лицензии
 * 
 * Dispatches when:
 * - User uploads license (verification_status = 0, pending)
 * - Admin approves license (verification_status = 1, approved)
 * - Admin rejects license (verification_status = 2, rejected)
 * 
 * Frontend автоматически обновит:
 * - LicenseUploadSheet (карточка статуса)
 * - MainWorker (обводка шага 1)
 * - Banner (статус верификации)
 * - MyOrderCard (дисклеймер)
 */
class LicenseStatusChangedEvent implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $userId;
    public $verificationStatus;
    public $workDirection;
    public $licenseUrl;
    public $verificationComment;

    /**
     * Create a new event instance.
     *
     * @param array $data
     */
    public function __construct(array $data)
    {
        $this->userId = $data['user_id'];
        $this->verificationStatus = $data['verification_status'];
        $this->workDirection = $data['work_direction'] ?? null;
        $this->licenseUrl = $data['license_url'] ?? null;
        $this->verificationComment = $data['verification_comment'] ?? null;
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
        return 'license.status.changed';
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
            'verification_status' => $this->verificationStatus,
            'work_direction' => $this->workDirection,
            'license_url' => $this->licenseUrl,
            'verification_comment' => $this->verificationComment,
            'timestamp' => now()->toIso8601String(),
        ];
    }
}

