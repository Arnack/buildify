<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class DealExecutor extends Model
{
    use SoftDeletes;
    
    protected $table = 'deal_executors';

    protected $fillable = [
        'deal_id',
        'executor_id',
        'company_name',
        'phone',
        'estimate_amount',
        'estimate_file_url',
        'estimate_link',
        'is_selected',
        'is_manual',
    ];

    protected $casts = [
        'estimate_amount' => 'decimal:2',
        'is_selected' => 'boolean',
        'is_manual' => 'boolean',
    ];

    public function deal(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'deal_id', 'id');
    }

    public function executor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'executor_id', 'id');
    }
}


