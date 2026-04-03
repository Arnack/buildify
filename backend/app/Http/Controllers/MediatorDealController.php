<?php

namespace App\Http\Controllers;

use App\Enums\Users\Type;
use App\Models\DealExecutor;
use App\Models\DealMargin;
use App\Models\MediatorDeal;
use App\Models\Order;
use App\Models\OrderResponse;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class MediatorDealController extends Controller
{
    protected function assertCanManage(Order $order): void
    {
        $user = auth()->user();
        $can = $user && $user->type === Type::Mediator->value && $order->mediator_id === $user->id;
        throw_if(!$can, AccessDeniedHttpException::class, __('Forbidden'));
    }

    public function getExecutors(int $dealId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        // ✅ ИСПРАВЛЕНО: Убрали автоматический импорт исполнителей
        // Медиатор теперь сам добавляет исполнителей через "+ Add Manual" или "+ Search"
        // Это дает полный контроль медиатору над списком исполнителей
        
        $executors = $order->dealExecutors()->orderByDesc('is_selected')->get();
        Log::info('getExecutors returning', ['dealId' => $dealId, 'executors_count' => $executors->count(), 'executor_ids' => $executors->pluck('id')->toArray()]);
        return response()->json(['executors' => $executors]);
    }

    public function addExecutor(Request $request, int $dealId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $data = $request->validate([
            'company_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:50'],
            'user_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
        ]);

        // Проверяем, не добавлен ли уже этот исполнитель
        if (isset($data['user_id'])) {
            $existing = DealExecutor::where('deal_id', $order->id)
                ->where('executor_id', $data['user_id'])
                ->first();
            
            if ($existing) {
                return response()->json([
                    'success' => false,
                    'message' => 'This executor is already added to this deal',
                ], 400);
            }
            
            // Проверяем, что это действительно исполнитель
            $user = User::where('id', $data['user_id'])
                ->where('type', Type::Executor->value)
                ->first();
                
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Executor not found',
                ], 404);
            }
        }

        $executor = DealExecutor::create([
            'deal_id' => $order->id,
            'executor_id' => $data['user_id'] ?? null,
            'company_name' => $data['company_name'],
            'phone' => $data['phone'],
            'is_manual' => !isset($data['user_id']), // false если из системы, true если ручной
        ]);

        return response()->json([
            'success' => true,
            'executor' => $executor
        ], 201);
    }

    public function updateExecutor(Request $request, int $dealId, int $executorId): JsonResponse
    {
        Log::info('updateExecutor called', [
            'dealId' => $dealId, 
            'executorId' => $executorId,
            'request_data' => $request->all()
        ]);
        
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $executor = DealExecutor::query()->where('deal_id', $order->id)->findOrFail($executorId);

        try {
            $data = $request->validate([
                'company_name' => ['sometimes', 'string', 'max:255'],
                'phone' => ['sometimes', 'string', 'max:50'],
                'estimate_amount' => ['sometimes', 'numeric', 'min:0.01'],
                'estimate_link' => ['sometimes', 'nullable', 'url', 'max:2048'],
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::error('Validation failed in updateExecutor', [
                'errors' => $e->errors(),
                'request_data' => $request->all()
            ]);
            throw $e;
        }

        $executor->update($data);
        
        // Если этот исполнитель выбран и изменилась сумма, пересчитываем маржу
        if ($executor->is_selected && isset($data['estimate_amount'])) {
            $margin = DealMargin::query()->where('deal_id', $order->id)->first();
            if ($margin) {
                $budget = (float) $data['estimate_amount'];
                $commission = (float) ($margin->commission_percent ?? 0);
                $margin->update([
                    'project_budget' => $budget,
                    'margin_amount' => $budget * ($commission / 100),
                ]);
            }
        }
        
        return response()->json(['executor' => $executor->refresh()]);
    }

    public function deleteExecutor(int $dealId, int $executorId): JsonResponse
    {
        Log::info('deleteExecutor called', ['dealId' => $dealId, 'executorId' => $executorId]);
        
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $executor = DealExecutor::query()->where('deal_id', $order->id)->findOrFail($executorId);
        Log::info('Executor found, deleting', ['executor_id' => $executor->id, 'company_name' => $executor->company_name]);
        
        $executor->delete();
        
        Log::info('Executor deleted successfully', ['executor_id' => $executorId]);
        return response()->json(['success' => true, 'message' => 'Executor deleted successfully']);
    }

    public function uploadEstimate(Request $request, int $dealId, int $executorId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        // Debug logging
        \Log::info('uploadEstimate called', [
            'has_file' => $request->hasFile('file'),
            'all_keys' => array_keys($request->all()),
            'files' => $request->allFiles(),
        ]);

        $request->validate([
            'file' => ['required', 'file', 'mimes:pdf,xls,xlsx,csv,jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $executor = DealExecutor::query()->where('deal_id', $order->id)->findOrFail($executorId);

        $path = $request->file('file')->store('estimates', ['disk' => 'public']);
        $url = Storage::disk('public')->url($path);

        $executor->update([
            'estimate_file_url' => $url,
        ]);

        return response()->json(['executor' => $executor->refresh()]);
    }

    public function selectExecutor(Request $request, int $dealId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $data = $request->validate([
            'executor_id' => ['required', 'integer'], // deal_executors.id
        ]);

        $selected = null;
        
        try {
            DB::transaction(function () use ($order, $data, &$selected) {
                DealExecutor::where('deal_id', $order->id)->update(['is_selected' => false]);
                $selected = DealExecutor::where('deal_id', $order->id)->findOrFail($data['executor_id']);
                
                // Validate estimate amount before selection
                $amount = (float) ($selected->estimate_amount ?? 0);
                if ($amount <= 0) {
                    throw new \Exception("Cannot select executor \"{$selected->company_name}\": Estimate amount must be greater than 0");
                }
                
                $selected->update(['is_selected' => true]);

                // If margin exists, sync project_budget
                $margin = DealMargin::query()->where('deal_id', $order->id)->first();
                if ($margin) {
                    $budget = (float) ($selected->estimate_amount ?? 0);
                    $commission = (float) ($margin->commission_percent ?? 0);
                    $margin->update([
                        'selected_executor_id' => $selected->id,
                        'project_budget' => $budget,
                        'margin_amount' => $budget * ($commission / 100),
                    ]);
                }
                
                // Update MediatorDeal with executor info and budget
                $mediatorDeal = MediatorDeal::where('order_id', $order->id)
                    ->where('status', MediatorDeal::STATUS_IN_PROGRESS)
                    ->first();
                
                if ($mediatorDeal) {
                    $budget = (float) ($selected->estimate_amount ?? 0);
                    $mediatorDeal->update([
                        'executor_id' => $selected->executor_id,
                        'project_budget' => $budget,
                    ]);
                }
                
                // Update Order with executor_id
                if ($selected->executor_id) {
                    $order->update([
                        'executor_id' => $selected->executor_id,
                    ]);
                }
            });
        } catch (\Exception $e) {
            Log::error('Error selecting executor', [
                'deal_id' => $dealId,
                'executor_id' => $data['executor_id'],
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'error' => $e->getMessage()
            ], 400);
        }
        
        // Отправляем уведомление исполнителю, если он есть в системе
        if ($selected && $selected->executor_id) {
            $this->sendExecutorSelectedByMediatorNotification($order, $selected);
        } else {
            Log::info('Skipping notification for manually added executor', [
                'deal_executor_id' => $selected->id,
                'is_manual' => $selected->is_manual,
                'has_executor_id' => $selected->executor_id !== null,
                'order_id' => $order->id,
            ]);
        }

        return response()->json(['success' => true]);
    }

    public function unselectExecutor(Request $request, int $dealId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $data = $request->validate([
            'executor_id' => ['required', 'integer'], // deal_executors.id
        ]);

        DB::transaction(function () use ($order, $data) {
            DealExecutor::where('deal_id', $order->id)->update(['is_selected' => false]);

            // Clear margin selected_executor_id
            $margin = DealMargin::query()->where('deal_id', $order->id)->first();
            if ($margin) {
                $margin->update([
                    'selected_executor_id' => null,
                ]);
            }
            
            // Clear MediatorDeal executor_id, project_budget, and commission
            $mediatorDeal = MediatorDeal::where('order_id', $order->id)
                ->where('status', MediatorDeal::STATUS_IN_PROGRESS)
                ->first();
            
            if ($mediatorDeal) {
                $mediatorDeal->update([
                    'executor_id' => null,
                    'project_budget' => 0,
                    'commission_percent' => 0,
                    'commission_amount' => 0,
                ]);
            }
            
            // Clear Order executor_id
            $order->update([
                'executor_id' => null,
            ]);
        });

        return response()->json(['success' => true, 'message' => 'Executor unselected successfully'], 200);
    }

    public function saveMargin(Request $request, int $dealId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $data = $request->validate([
            'commission_percent' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);

        $executors = $order->dealExecutors()->get();
        
        // Validation 1: Минимум один исполнитель
        if ($executors->isEmpty()) {
            return response()->json([
                'success' => false,
                'error' => 'At least one executor required',
            ], 400);
        }

        // Validation 2: Выбран один утверждённый исполнитель
        $selected = DealExecutor::query()->where('deal_id', $order->id)->where('is_selected', true)->first();
        if (!$selected) {
            return response()->json([
                'success' => false,
                'error' => 'No selected executor. Please select one.',
            ], 400);
        }

        // Validation 3: Проверяем только ВЫБРАННОГО исполнителя (только сумма обязательна)
        $amount = (float) ($selected->estimate_amount ?? 0);

        if ($amount <= 0) {
            return response()->json([
                'success' => false,
                'error' => "Selected executor \"{$selected->company_name}\": Estimate amount must be > 0",
            ], 400);
        }

        $budget = (float) ($selected->estimate_amount ?? 0);
        $commission = (float) $data['commission_percent'];
        $marginAmount = $budget * ($commission / 100);

        $margin = DealMargin::updateOrCreate(
            ['deal_id' => $order->id],
            [
                'selected_executor_id' => $selected->id,
                'project_budget' => $budget,
                'commission_percent' => $commission,
                'margin_amount' => $marginAmount,
            ]
        );
        
        // Update MediatorDeal with commission info
        $mediatorDeal = MediatorDeal::where('order_id', $order->id)
            ->where('status', MediatorDeal::STATUS_IN_PROGRESS)
            ->first();
        
        if ($mediatorDeal) {
            $mediatorDeal->update([
                'commission_percent' => $commission,
                'commission_amount' => $marginAmount,
            ]);
        }
        
        // Update MediatorTransaction with new commission amount
        $transaction = \App\Models\MediatorTransaction::where('order_id', $order->id)
            ->where('type', 'commission')
            ->first();
        
        if ($transaction) {
            $transaction->update([
                'commission_amount' => $marginAmount,
            ]);
        }
        
        // Update Order mediator_commission
        $order->update([
            'mediator_commission' => $marginAmount,
        ]);

        return response()->json([
            'success' => true,
            'margin' => $margin,
        ]);
    }

    public function updateMarginPercent(Request $request, int $dealId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $data = $request->validate([
            'commission_percent' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);

        // Находим или создаем запись маржи
        $margin = DealMargin::query()->where('deal_id', $order->id)->first();
        
        // Получаем ID выбранного исполнителя (если есть)
        $selectedExecutor = $order->dealExecutors()
            ->where('is_selected', true)
            ->first();
        
        if (!$margin) {
            // Создаем новую запись
            $commission = (float)$data['commission_percent'];
            $budget = $selectedExecutor ? (float)($selectedExecutor->estimate_amount ?? 0) : 0;
            $marginAmount = $budget * ($commission / 100);
            
            $margin = DealMargin::create([
                'deal_id' => $order->id,
                'selected_executor_id' => $selectedExecutor?->id,
                'commission_percent' => $commission,
                'project_budget' => $budget,
                'margin_amount' => $marginAmount,
            ]);
            
            // Update MediatorDeal with commission info (if executor is selected)
            if ($selectedExecutor && $marginAmount > 0) {
                $mediatorDeal = MediatorDeal::where('order_id', $order->id)
                    ->where('status', MediatorDeal::STATUS_IN_PROGRESS)
                    ->first();
                
                if ($mediatorDeal) {
                    $mediatorDeal->update([
                        'commission_percent' => $commission,
                        'commission_amount' => $marginAmount,
                    ]);
                }
                
                // Update MediatorTransaction with new commission amount
                $transaction = \App\Models\MediatorTransaction::where('order_id', $order->id)
                    ->where('type', 'commission')
                    ->first();
                
                if ($transaction) {
                    $transaction->update([
                        'commission_amount' => $marginAmount,
                    ]);
                }
                
                // Update Order mediator_commission
                $order->update([
                    'mediator_commission' => $marginAmount,
                ]);
            }
        } else {
            // Обновляем процент и пересчитываем маржу
            $commission = (float) $data['commission_percent'];
            $budget = (float) ($margin->project_budget ?? 0);
            $marginAmount = $budget * ($commission / 100);
            
            $margin->update([
                'commission_percent' => $commission,
                'margin_amount' => $marginAmount,
            ]);
            
            // Update MediatorDeal with commission info
            $mediatorDeal = MediatorDeal::where('order_id', $order->id)
                ->where('status', MediatorDeal::STATUS_IN_PROGRESS)
                ->first();
            
            if ($mediatorDeal) {
                $mediatorDeal->update([
                    'commission_percent' => $commission,
                    'commission_amount' => $marginAmount,
                ]);
            }
            
            // Update MediatorTransaction with new commission amount
            $transaction = \App\Models\MediatorTransaction::where('order_id', $order->id)
                ->where('type', 'commission')
                ->first();
            
            if ($transaction) {
                $transaction->update([
                    'commission_amount' => $marginAmount,
                ]);
            }
            
            // Update Order mediator_commission
            $order->update([
                'mediator_commission' => $marginAmount,
            ]);
        }

        return response()->json([
            'success' => true,
            'margin' => $margin->refresh(),
        ]);
    }

    public function getMargin(int $dealId): JsonResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);
        $margin = DealMargin::query()->where('deal_id', $order->id)->first();
        return response()->json(['margin' => $margin]);
    }

    public function downloadEstimate(int $dealId, int $executorId): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        $order = Order::query()->findOrFail($dealId);
        $this->assertCanManage($order);

        $executor = DealExecutor::query()->where('deal_id', $order->id)->findOrFail($executorId);
        
        if (!$executor->estimate_file_url) {
            abort(404, 'File not found');
        }

        // Извлекаем путь к файлу из URL
        $filePath = str_replace('/storage/', '', parse_url($executor->estimate_file_url, PHP_URL_PATH));
        $fullPath = storage_path('app/public/' . $filePath);

        \Log::info('downloadEstimate called', [
            'dealId' => $dealId,
            'executorId' => $executorId,
            'fileUrl' => $executor->estimate_file_url,
            'filePath' => $filePath,
            'fullPath' => $fullPath,
            'fileExists' => file_exists($fullPath)
        ]);

        if (!file_exists($fullPath)) {
            abort(404, 'File not found on disk: ' . $fullPath);
        }

        return response()->file($fullPath);
    }
    
    /**
     * Отправить уведомление исполнителю о выборе медиатором
     */
    private function sendExecutorSelectedByMediatorNotification(Order $order, DealExecutor $dealExecutor): void
    {
        try {
            Log::info('Attempting to send executor selected notification', [
                'deal_executor_id' => $dealExecutor->id,
                'executor_id' => $dealExecutor->executor_id,
                'is_manual' => $dealExecutor->is_manual,
                'order_id' => $order->id,
            ]);
            
            $executor = $dealExecutor->executor;
            if (!$executor) {
                Log::warning('Executor not found for deal executor - skipping notification', [
                    'deal_executor_id' => $dealExecutor->id,
                    'executor_id' => $dealExecutor->executor_id,
                    'is_manual' => $dealExecutor->is_manual,
                    'reason' => 'executor_id is null or user not found in database',
                ]);
                return;
            }

            $mediator = $order->mediator;
            if (!$mediator) {
                Log::warning('Mediator not found for order', [
                    'order_id' => $order->id,
                    'mediator_id' => $order->mediator_id,
                ]);
                return;
            }

            // Получаем язык исполнителя для локализации
            $userLang = $executor->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = App::getLocale();
            App::setLocale($lang);

            $title = __('notification.executor_selected_by_mediator.title');
            $message = __('notification.executor_selected_by_mediator.message', [
                'mediator_name' => $mediator->name,
                'order_title' => $order->title
            ]);

            App::setLocale($currentLocale);

            $notification = UserNotification::create([
                'user_id' => $executor->id,
                'data' => json_encode([
                    'type' => 'executor_selected_by_mediator',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'mediator_id' => $mediator->id,
                    'mediator_name' => $mediator->name,
                    'is_mediator' => true,
                ]),
                'read_at' => null,
            ]);

            Log::info('Executor selected by mediator notification created', [
                'notification_id' => $notification->id,
                'order_id' => $order->id,
                'executor_id' => $executor->id,
                'mediator_id' => $mediator->id,
            ]);

            // Отправляем push-уведомление
            $pushService = app(\App\Services\PushNotificationService::class);
            $pushService->sendToUser($executor, $title, $message);

        } catch (\Exception $e) {
            Log::error('Failed to send executor selected by mediator notification', [
                'order_id' => $order->id,
                'deal_executor_id' => $dealExecutor->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }
    }
}


