<?php

namespace App\Providers;

use App\Listeners\StripeEventListener;
use App\Models\Order;
use App\Models\Complaint;
use App\Models\Transaction;
use App\Models\WalletTransaction;
use App\Models\PartnerReward;
use App\Observers\OrderObserver;
use App\Observers\ComplaintObserver;
use App\Observers\PartnerProgramObserver;
use App\Observers\TransactionObserver;
use App\Observers\WalletTransactionObserver;
use App\Observers\PartnerRewardObserver;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;
use Laravel\Cashier\Events\WebhookReceived;

class EventServiceProvider extends ServiceProvider
{
    protected $listen = [
        WebhookReceived::class => [
            StripeEventListener::class,
        ],
    ];

    /**
     * Register any events for your application.
     */
    public function boot(): void
    {
        parent::boot();

        // Регистрируем observers
        Order::observe(OrderObserver::class);
        Order::observe(PartnerProgramObserver::class); // Партнерская программа
        Complaint::observe(ComplaintObserver::class);
        Transaction::observe(TransactionObserver::class); // Партнёрские вознаграждения (старая система)
        WalletTransaction::observe(WalletTransactionObserver::class); // ✅ НОВОЕ: Партнёрские вознаграждения при пополнении
        PartnerReward::observe(PartnerRewardObserver::class); // ✅ НОВОЕ: Обновление уровня менеджера
    }
}

