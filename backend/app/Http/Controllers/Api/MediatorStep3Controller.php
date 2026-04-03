<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MediatorDeal;
use App\Services\InvoiceService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class MediatorStep3Controller extends Controller
{
    protected InvoiceService $invoiceService;

    public function __construct(InvoiceService $invoiceService)
    {
        $this->invoiceService = $invoiceService;
    }

    /**
     * GET /api/mediator/deals/{id}/step3 - получить данные для шага 3
     */
    public function getStep3Data(int $dealId): JsonResponse
    {
        try {
            // $dealId может быть как mediator_deal.id, так и order_id
            // Ищем АКТИВНУЮ сделку
            $deal = MediatorDeal::with(['order.author', 'order.executor', 'executor', 'mediator', 'invoice'])
                ->where('mediator_id', Auth::id())
                ->where('status', MediatorDeal::STATUS_IN_PROGRESS)
                ->where(function($query) use ($dealId) {
                    $query->where('id', $dealId)
                          ->orWhere('order_id', $dealId);
                })
                ->first();

            // Если сделка всё ещё не найдена, создаём её автоматически
            if (!$deal) {
                // Получаем заказ
                $order = \App\Models\Order::where('id', $dealId)
                    ->where('mediator_id', Auth::id())
                    ->first();

                if (!$order) {
                    return response()->json(['error' => 'Order not found or you are not the mediator'], 404);
                }

                // Создаём сделку
                $deal = MediatorDeal::create([
                    'order_id' => $order->id,
                    'mediator_id' => Auth::id(),
                    'executor_id' => $order->executor_id,
                    'project_budget' => $order->max_amount ?? 0,
                    'commission_percent' => 0,
                    'commission_amount' => $order->mediator_margin ?? 0,
                    'status' => MediatorDeal::STATUS_IN_PROGRESS,
                ]);

                // Загружаем связи
                $deal->load(['order.author', 'order.executor', 'executor', 'mediator', 'invoice']);

                Log::info('Auto-created mediator deal for step 3', [
                    'deal_id' => $deal->id,
                    'order_id' => $order->id,
                    'mediator_id' => Auth::id()
                ]);
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'deal' => $deal,
                    'order' => $deal->order,
                    'executor' => $deal->executor,
                    'invoice' => $deal->invoice,
                    'can_close_successfully' => $deal->canCloseSuccessfully(),
                    'can_close_unsuccessfully' => $deal->canCloseUnsuccessfully(),
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error getting step 3 data', [
                'deal_id' => $dealId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'error' => 'Internal server error',
                'message' => config('app.debug') ? $e->getMessage() : 'An error occurred'
            ], 500);
        }
    }

    /**
     * POST /api/mediator/deals/{id}/invoice/generate - сгенерировать инвойс
     */
    public function generateInvoice(int $dealId): JsonResponse
    {
        try {
            $deal = MediatorDeal::with(['order.author', 'order.executor', 'executor'])
                ->where('id', $dealId)
                ->where('mediator_id', Auth::id())
                ->first();

            if (!$deal) {
                return response()->json(['error' => 'Deal not found'], 404);
            }

            $invoice = $this->invoiceService->generateInvoice($deal);

            return response()->json([
                'success' => true,
                'message' => 'Invoice generated successfully',
                'data' => [
                    'invoice' => $invoice,
                    'download_url' => $this->invoiceService->getInvoiceDownloadUrl($invoice)
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error generating invoice', [
                'deal_id' => $dealId,
                'error' => $e->getMessage()
            ]);

            return response()->json(['error' => 'Failed to generate invoice'], 500);
        }
    }

    /**
     * POST /api/mediator/deals/{id}/invoice/generate-with-data - сгенерировать инвойс с данными формы
     */
    public function generateInvoiceWithData(Request $request, int $dealId): JsonResponse
    {
        try {
            // Логируем входящие данные
            Log::info('Invoice generation request', [
                'deal_id' => $dealId,
                'request_data' => $request->all()
            ]);
            
            // Валидация данных
            $validator = Validator::make($request->all(), [
                'invoice_no' => 'nullable|max:50',
                'invoice_date' => 'nullable|date',
                
                // FROM (обязательно)
                'from_company_name' => 'required|max:255',
                'from_license' => 'nullable|max:100',
                'from_trn' => 'nullable|max:100',
                'from_bank_name' => 'nullable|max:255',
                'from_bank_account' => 'nullable|max:100',
                'from_iban' => 'nullable|max:100',
                'from_swift' => 'nullable|max:50',
                'from_address' => 'nullable|max:500',
                'from_po' => 'nullable|max:50',
                'from_phone' => 'nullable|max:50',
                'from_email' => 'nullable|max:255',
                
                // TO (обязательно)
                'to_company_name' => 'required|max:255',
                'to_license' => 'nullable|max:100',
                'to_trn' => 'nullable|max:100',
                'to_bank_name' => 'nullable|max:255',
                'to_bank_account' => 'nullable|max:100',
                'to_iban' => 'nullable|max:100',
                'to_swift' => 'nullable|max:50',
                'to_address' => 'nullable|max:500',
                'to_po' => 'nullable|max:50',
                'to_phone' => 'nullable|max:50',
                'to_email' => 'nullable|max:255',
                
                // Financial (только числа)
                'subtotal' => 'required|numeric|min:0',
                'vat_rate' => 'required|numeric|min:0|max:100',
                'vat_amount' => 'required|numeric|min:0',
                'total_amount' => 'required|numeric|min:0',
                
                // Additional
                'notes' => 'nullable|max:1000',
                'authorized_signature' => 'nullable|max:255',
            ]);

            if ($validator->fails()) {
                Log::error('Invoice validation failed', [
                    'deal_id' => $dealId,
                    'errors' => $validator->errors()->toArray(),
                    'failed_rules' => $validator->failed()
                ]);
                
                return response()->json([
                    'success' => false,
                    'error' => 'Validation failed',
                    'messages' => $validator->errors()
                ], 422);
            }

            $deal = MediatorDeal::with(['order.author', 'order.executor', 'executor'])
                ->where('id', $dealId)
                ->where('mediator_id', Auth::id())
                ->first();

            if (!$deal) {
                return response()->json([
                    'success' => false,
                    'error' => 'Deal not found'
                ], 404);
            }

            // Генерируем инвойс с данными формы
            $invoice = $this->invoiceService->generateInvoiceWithData($deal, $request->all());

            return response()->json([
                'success' => true,
                'message' => 'Invoice generated successfully',
                'data' => [
                    'invoice' => $invoice,
                    'download_url' => $this->invoiceService->getInvoiceDownloadUrl($invoice)
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error generating invoice with data', [
                'deal_id' => $dealId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to generate invoice',
                'message' => config('app.debug') ? $e->getMessage() : 'An error occurred'
            ], 500);
        }
    }

    /**
     * POST /api/mediator/deals/{id}/invoice/send - отправить инвойс на email
     */
    public function sendInvoice(int $dealId): JsonResponse
    {
        try {
            $deal = MediatorDeal::with(['invoice', 'order.author'])
                ->where('id', $dealId)
                ->where('mediator_id', Auth::id())
                ->first();

            if (!$deal) {
                return response()->json(['error' => 'Deal not found'], 404);
            }

            if (!$deal->invoice) {
                return response()->json(['error' => 'Invoice not generated yet'], 400);
            }

            $success = $this->invoiceService->sendInvoice($deal->invoice);

            if (!$success) {
                return response()->json(['error' => 'Failed to send invoice'], 500);
            }

            return response()->json([
                'success' => true,
                'message' => 'Invoice sent successfully',
                'data' => [
                    'invoice' => $deal->invoice->fresh()
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error sending invoice', [
                'deal_id' => $dealId,
                'error' => $e->getMessage()
            ]);

            return response()->json(['error' => 'Failed to send invoice'], 500);
        }
    }

    /**
     * GET /api/mediator/deals/{id}/invoice/download - скачать PDF
     */
    public function downloadInvoice(int $dealId)
    {
        try {
            $deal = MediatorDeal::with(['invoice'])
                ->where('id', $dealId)
                ->where('mediator_id', Auth::id())
                ->first();

            if (!$deal) {
                return response()->json(['error' => 'Deal not found'], 404);
            }

            if (!$deal->invoice || !$deal->invoice->invoice_pdf_url) {
                return response()->json(['error' => 'Invoice not generated yet'], 400);
            }

            $filePath = Storage::disk('public')->path($deal->invoice->invoice_pdf_url);
            
            if (!file_exists($filePath)) {
                return response()->json(['error' => 'Invoice file not found'], 404);
            }

            return response()->download($filePath, 'invoice_' . $deal->invoice->invoice_number . '.pdf');

        } catch (\Exception $e) {
            Log::error('Error downloading invoice', [
                'deal_id' => $dealId,
                'error' => $e->getMessage()
            ]);

            return response()->json(['error' => 'Failed to download invoice'], 500);
        }
    }

    /**
     * POST /api/mediator/deals/{id}/commission/received - отметить получение комиссии
     */
    public function markCommissionReceived(Request $request, int $dealId): JsonResponse
    {
        try {
            $validator = Validator::make($request->all(), [
                'commission_received_at' => 'required|date',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'error' => 'Validation failed',
                    'messages' => $validator->errors()
                ], 422);
            }

            $deal = MediatorDeal::with(['invoice'])
                ->where('id', $dealId)
                ->where('mediator_id', Auth::id())
                ->first();

            if (!$deal) {
                return response()->json(['error' => 'Deal not found'], 404);
            }

            if (!$deal->invoice) {
                return response()->json(['error' => 'Invoice not generated yet'], 400);
            }

            if (!$deal->invoice->canMarkCommissionReceived()) {
                return response()->json(['error' => 'Cannot mark commission as received'], 400);
            }

            $deal->invoice->update([
                'commission_received_at' => $request->commission_received_at
            ]);

            $deal->invoice->markCommissionReceived();

            return response()->json([
                'success' => true,
                'message' => 'Commission marked as received',
                'data' => [
                    'invoice' => $deal->invoice->fresh()
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error marking commission as received', [
                'deal_id' => $dealId,
                'error' => $e->getMessage()
            ]);

            return response()->json(['error' => 'Failed to mark commission as received'], 500);
        }
    }

    /**
     * POST /api/mediator/deals/{id}/close - закрыть сделку
     */
    public function closeDeal(Request $request, int $dealId): JsonResponse
    {
        try {
            $validator = Validator::make($request->all(), [
                'type' => 'required|in:success,failure',
                'reason' => 'required_if:type,failure|string|max:1000',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'error' => 'Validation failed',
                    'messages' => $validator->errors()
                ], 422);
            }

            $deal = MediatorDeal::with(['invoice'])
                ->where('id', $dealId)
                ->where('mediator_id', Auth::id())
                ->first();

            if (!$deal) {
                return response()->json(['error' => 'Deal not found'], 404);
            }

            if ($request->type === 'success') {
                if (!$deal->canCloseSuccessfully()) {
                    return response()->json([
                        'error' => 'Cannot close deal successfully',
                        'message' => 'Invoice must be generated and commission must be received'
                    ], 400);
                }

                $deal->closeSuccessfully();
                $message = 'Deal closed successfully';

            } else {
                if (!$deal->canCloseUnsuccessfully()) {
                    return response()->json(['error' => 'Cannot close deal unsuccessfully'], 400);
                }

                $deal->closeUnsuccessfully($request->reason);
                $message = 'Deal closed unsuccessfully';
            }

            Log::info('Deal closed', [
                'deal_id' => $dealId,
                'type' => $request->type,
                'mediator_id' => Auth::id()
            ]);

            return response()->json([
                'success' => true,
                'message' => $message,
                'data' => [
                    'deal' => $deal->fresh()
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error closing deal', [
                'deal_id' => $dealId,
                'error' => $e->getMessage()
            ]);

            return response()->json(['error' => 'Failed to close deal'], 500);
        }
    }

    /**
     * GET /api/mediator/deals/{id}/invoice/next-number - получить следующий номер инвойса
     */
    public function getNextInvoiceNumber(int $dealId): JsonResponse
    {
        try {
            $nextNumber = $this->invoiceService->getNextInvoiceNumber();

            return response()->json([
                'success' => true,
                'next_invoice_number' => $nextNumber,
            ]);
        } catch (\Exception $e) {
            Log::error('Error getting next invoice number', [
                'deal_id' => $dealId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to get next invoice number'
            ], 500);
        }
    }
    
    /**
     * POST /api/mediator/deals/{id}/commission/date - сохранить дату комиссии
     */
    public function saveCommissionDate(Request $request, int $dealId): JsonResponse
    {
        Log::info('saveCommissionDate called', [
            'deal_id' => $dealId,
            'request_data' => $request->all(),
            'user_id' => Auth::id(),
        ]);
        
        try {
            $validator = Validator::make($request->all(), [
                'commission_date' => 'required|date',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'error' => 'Validation failed',
                    'messages' => $validator->errors()
                ], 422);
            }

            // $dealId может быть как mediator_deal.id, так и order_id - пробуем оба варианта
            $deal = MediatorDeal::where('mediator_id', Auth::id())
                ->where('status', MediatorDeal::STATUS_IN_PROGRESS)
                ->where(function($query) use ($dealId) {
                    $query->where('id', $dealId)
                          ->orWhere('order_id', $dealId);
                })
                ->first();

            if (!$deal) {
                Log::warning('Deal not found in saveCommissionDate', [
                    'deal_id' => $dealId,
                    'user_id' => Auth::id(),
                ]);
                return response()->json(['error' => 'Deal not found'], 404);
            }

            $deal->update([
                'commission_date' => $request->commission_date
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Commission date saved',
                'data' => [
                    'commission_date' => $deal->commission_date
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error saving commission date', [
                'deal_id' => $dealId,
                'error' => $e->getMessage()
            ]);

            return response()->json(['error' => 'Failed to save commission date'], 500);
        }
    }
}