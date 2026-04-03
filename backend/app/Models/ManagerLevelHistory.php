<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ManagerLevelHistory extends Model
{
    protected $table = 'manager_level_history';
    
    protected $fillable = [
        'manager_id',
        'old_level',
        'new_level',
        'old_rate',
        'new_rate',
        'revenue_at_change',
    ];
    
    protected $casts = [
        'old_level' => 'integer',
        'new_level' => 'integer',
        'old_rate' => 'decimal:2',
        'new_rate' => 'decimal:2',
        'revenue_at_change' => 'decimal:2',
    ];
    
    /**
     * Менеджер, которому принадлежит запись истории
     */
    public function manager(): BelongsTo
    {
        return $this->belongsTo(Partner::class, 'manager_id');
    }
}





