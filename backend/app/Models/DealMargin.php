<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DealMargin extends Model
{
    protected $table = 'deal_margin';

    protected $fillable = [
        'deal_id',
        'selected_executor_id',
        'project_budget',
        'commission_percent',
        'margin_amount',
    ];

    protected $casts = [
        'project_budget' => 'decimal:2',
        'commission_percent' => 'integer',
        'margin_amount' => 'decimal:2',
    ];

    public function deal(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'deal_id', 'id');
    }

    public function selectedExecutor(): BelongsTo
    {
        return $this->belongsTo(DealExecutor::class, 'selected_executor_id', 'id');
    }
}


