<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Orchid\Filters\Filterable;
use Orchid\Screen\AsSource;

class MediatorDeal extends Model
{
    use AsSource, Filterable;

    protected $fillable = [
        'order_id',
        'mediator_id',
        'executor_id',
        'project_budget',
        'commission_percent',
        'commission_amount',
        'commission_date',
        'status',
        'notes',
        'closed_at',
        'closed_reason',
    ];

    protected $casts = [
        'project_budget' => 'decimal:2',
        'commission_percent' => 'decimal:2',
        'commission_amount' => 'decimal:2',
        'commission_date' => 'date',
        'closed_at' => 'datetime',
    ];

    // Статусы сделки
    const STATUS_IN_PROGRESS = 'in_progress';
    const STATUS_COMPLETED_SUCCESS = 'completed_success';
    const STATUS_COMPLETED_FAILED = 'completed_failed';
    const STATUS_CANCELLED = 'cancelled';

    /**
     * Связь с заказом
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * Связь с посредником
     */
    public function mediator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mediator_id');
    }

    /**
     * Связь с исполнителем
     */
    public function executor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'executor_id');
    }

    /**
     * Связь с инвойсом
     */
    public function invoice(): HasOne
    {
        return $this->hasOne(DealInvoice::class, 'deal_id');
    }

    /**
     * Связь с данными комиссии из Step 2 (deal_margin)
     */
    public function dealMargin()
    {
        return $this->hasOne(DealMargin::class, 'deal_id', 'order_id');
    }

    /**
     * Получить выбранного исполнителя из Step 2 (deal_executors)
     */
    public function selectedExecutor()
    {
        return $this->hasOneThrough(
            DealExecutor::class,
            DealMargin::class,
            'deal_id', // Foreign key on deal_margin table
            'id', // Foreign key on deal_executors table
            'order_id', // Local key on mediator_deals table
            'selected_executor_id' // Local key on deal_margin table
        );
    }

    /**
     * Все исполнители сделки из Step 2
     */
    public function dealExecutors()
    {
        return $this->hasMany(DealExecutor::class, 'deal_id', 'order_id');
    }

    /**
     * Получить название статуса
     */
    public function getStatusNameAttribute(): string
    {
        return match ($this->status) {
            self::STATUS_IN_PROGRESS => 'В работе',
            self::STATUS_COMPLETED_SUCCESS => 'Завершена успешно',
            self::STATUS_COMPLETED_FAILED => 'Завершена неуспешно',
            self::STATUS_CANCELLED => 'Отменена',
            default => 'Неизвестный статус',
        };
    }

    /**
     * Проверить, можно ли закрыть сделку успешно
     */
    public function canCloseSuccessfully(): bool
    {
        return $this->status === self::STATUS_IN_PROGRESS &&
               $this->invoice &&
               $this->invoice->invoice_pdf_url &&
               $this->invoice->commission_received_at;
    }

    /**
     * Проверить, можно ли закрыть сделку неуспешно
     */
    public function canCloseUnsuccessfully(): bool
    {
        return $this->status === self::STATUS_IN_PROGRESS;
    }

    /**
     * Закрыть сделку успешно
     */
    public function closeSuccessfully(): void
    {
        if (!$this->canCloseSuccessfully()) {
            throw new \Exception('Cannot close deal successfully. Requirements not met.');
        }

        $this->update([
            'status' => self::STATUS_COMPLETED_SUCCESS,
            'closed_at' => now(),
        ]);
    }

    /**
     * Закрыть сделку неуспешно
     */
    public function closeUnsuccessfully(string $reason): void
    {
        if (!$this->canCloseUnsuccessfully()) {
            throw new \Exception('Cannot close deal unsuccessfully.');
        }

        $this->update([
            'status' => self::STATUS_COMPLETED_FAILED,
            'closed_reason' => $reason,
            'closed_at' => now(),
        ]);
    }

    /**
     * Получить все возможные статусы
     */
    public static function getStatuses(): array
    {
        return [
            self::STATUS_IN_PROGRESS => 'В работе',
            self::STATUS_COMPLETED_SUCCESS => 'Завершена успешно',
            self::STATUS_COMPLETED_FAILED => 'Завершена неуспешно',
            self::STATUS_CANCELLED => 'Отменена',
        ];
    }
}