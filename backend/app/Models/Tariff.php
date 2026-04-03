<?php
// app/Models/Subscription.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Orchid\Attachment\Attachable;
use Orchid\Filters\Filterable;
use Orchid\Screen\AsSource;

class Tariff extends Model
{
    use AsSource, Filterable, Attachable;

    protected $fillable = [
        'name',
        'stripe_product_id',
        'stripe_price_id',
        'duration_days',
        'max_leads',              // было: max_orders - количество лидов (контактов)
        'max_response_slots',     // было: max_contacts - количество слотов откликов
        'price',
        'is_active',
        'is_test',
        'work_direction_id'
    ];

   // protected $allowedFilters = [
   //     'name',
   //     'price',
   //     'duration_days',
   //     'is_active'
   // ];

    protected $allowedSorts = [
        'name',
        'price',
        'duration_days',
        'created_at'
    ];

    /**
     * Связь с направлением работ
     */
    public function workDirection()
    {
        return $this->belongsTo(WorkDirection::class, 'work_direction_id');
    }

    /**
     * Accessor для обратной совместимости со старым кодом
     * @deprecated Use max_leads instead
     */
    public function getMaxOrdersAttribute()
    {
        return $this->max_leads;
    }

    /**
     * Accessor для обратной совместимости со старым кодом
     * @deprecated Use max_response_slots instead
     */
    public function getMaxContactsAttribute()
    {
        return $this->max_response_slots;
    }
}
