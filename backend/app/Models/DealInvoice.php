<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DealInvoice extends Model
{
    protected $fillable = [
        'deal_id',
        'invoice_number',
        'project_budget',
        'commission_percent',
        'commission_amount',
        'invoice_pdf_url',
        'sent_at',
        'commission_received_at',
        'status',
    ];

    protected $casts = [
        'project_budget' => 'decimal:2',
        'commission_percent' => 'decimal:2',
        'commission_amount' => 'decimal:2',
        'sent_at' => 'datetime',
        'commission_received_at' => 'datetime',
    ];

    public function deal(): BelongsTo
    {
        return $this->belongsTo(MediatorDeal::class, 'deal_id', 'id');
    }

    /**
     * Generate unique invoice number
     */
    public static function generateInvoiceNumber(): string
    {
        $prefix = 'INV';
        $year = date('Y');
        $month = date('m');
        
        // Get the last invoice number for this month
        $lastInvoice = self::where('invoice_number', 'like', $prefix . $year . $month . '%')
            ->orderBy('invoice_number', 'desc')
            ->first();
        
        if ($lastInvoice) {
            $lastNumber = (int) substr($lastInvoice->invoice_number, -4);
            $newNumber = $lastNumber + 1;
        } else {
            $newNumber = 1;
        }
        
        return $prefix . $year . $month . str_pad($newNumber, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Check if invoice can be sent
     */
    public function canBeSent(): bool
    {
        return $this->status === 'draft' && !empty($this->invoice_pdf_url);
    }

    /**
     * Check if commission can be marked as received
     */
    public function canMarkCommissionReceived(): bool
    {
        // Можно отметить комиссию для любого инвойса кроме отмененного
        return $this->status !== 'cancelled' && !$this->commission_received_at;
    }

    /**
     * Mark commission as received
     */
    public function markCommissionReceived(): void
    {
        $this->update([
            'commission_received_at' => now(),
            'status' => 'paid'
        ]);
    }
}