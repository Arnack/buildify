<?php

namespace App\Http\Controllers;

use App\Enums\Order\ResponseStatus;
use App\Enums\Order\Status;
use App\Enums\Users\Type;
use App\Http\Requests\Order\IndexRequest;
use App\Http\Requests\Order\StoreRequest;
use App\Http\Requests\Order\UpdateRequest;
use App\Models\Order;
use App\Models\UserNotification;
use App\Models\WorkDirection;
use App\Models\WorkType;
use App\Services\WorkService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Throwable;

class OrderController extends Controller
{
    /**
     * Получить заказы поиска
     * @param IndexRequest $request
     * @return JsonResponse
     */
    public function index(IndexRequest $request): JsonResponse
    {
        // Debug logging
        \Log::info('OrderController::index called', [
            'sort_by' => $request->get('sort_by'),
            'sort_direction' => $request->get('sort_direction'),
            'page' => $request->get('page'),
            'per_page' => $request->get('per_page'),
            'all_params' => $request->all()
        ]);

        $sortBy = $request->get('sort_by', 'created_at');
        $sortDirection = $request->get('sort_direction', 'asc');
        $page = $request->get('page', 1);
        $perPage = $request->get('per_page', 10);

        // Ensure we don't use planned_start_date (field was removed)
        if ($sortBy === 'planned_start_date') {
            $sortBy = 'created_at';
            \Log::warning('Attempted to sort by planned_start_date, changed to created_at', [
                'original_sort_by' => $request->get('sort_by'),
                'user_id' => auth()->id()
            ]);
        }

        // Validate sort field exists in table
        $allowedSortFields = ['created_at', 'max_amount', 'id', 'title', 'status'];
        if (!in_array($sortBy, $allowedSortFields)) {
            $sortBy = 'created_at';
            \Log::warning('Invalid sort field provided, changed to created_at', [
                'invalid_sort_by' => $request->get('sort_by')
            ]);
        }

        $query = Order::query()
            ->whereIn('status', [Status::SearchExecutor->value, Status::SelectingExecutor->value])
            ->orderBy($sortBy, $sortDirection)
            ->withCount('files');

        $user = auth()->user();
        
        // ✅ Исключаем заказы, на которые исполнитель уже откликался (включая удаленные отклики)
        if ($user && $user->type === Type::Executor->value) {
            $query->whereDoesntHave('orderResponses', function ($q) use ($user) {
                $q->where('executor_id', $user->id);
            });
        }
        
        // Фильтрация по выбранным категориям только для исполнителей
        // Посредники видят все заказы без фильтрации по категориям
        if ($user && $user->type === Type::Executor->value) {
            $works = $user->works()->get(['direction', 'type']);

            if ($works->isEmpty()) {
                return response()->json([
                    'success' => true,
                    'result' => [],
                    'pagination' => [
                        'current_page' => 1,
                        'total_pages' => 0,
                        'total_items' => 0,
                        'per_page' => $perPage,
                        'has_more' => false,
                    ],
                ]);
            }

            // Преобразуем ключи в ID для совместимости с новой структурой БД
            $workDirectionIds = [];
            $workTypeIds = [];
            
            foreach ($works as $work) {
                // Получаем ID направления работ по ключу
                $direction = WorkService::getDirectionByKey($work->direction);
                if ($direction) {
                    $workDirectionIds[] = $direction->id;
                    
                    // Получаем ID типа работ по ключу
                    if ($work->type && $work->type !== $work->direction) {
                        $workType = WorkService::getWorkTypeByKey($work->type);
                        if ($workType) {
                            $workTypeIds[] = $workType->id;
                        }
                    }
                }
            }

            $query->where(function (Builder $builder) use ($workDirectionIds, $workTypeIds) {
                if (!empty($workDirectionIds)) {
                    $builder->whereIn('work_direction', $workDirectionIds);
                }
                if (!empty($workTypeIds)) {
                    $builder->whereIn('work_type', $workTypeIds);
                }
            });
        }
        // Для посредников (Type::Mediator) фильтрация не применяется - они видят все заказы

        // Пагинация
        $orders = $query->with(['files', 'author'])
            ->paginate($perPage, ['*'], 'page', $page);

        $result = $orders->getCollection()->map(function (Order $order) {
            return [
                'id' => $order->id,
                'title' => $order->title,
                'work_direction' => $order->work_direction,
                'work_direction_label' => $this->getWorkDirectionLabel($order->work_direction),
                'work_direction_icon' => $this->getWorkDirectionIcon($order->work_direction),
                'work_type' => $order->work_type,
                'work_type_label' => $this->getWorkTypeLabel($order->work_type),
                'work_type_icon' => $this->getWorkTypeIcon($order->work_type),
                'description' => $order->description,

                'date_type' => $order->date_type,
                'work_date' => $order->work_date ? $order->work_date->format('Y-m-d') : null,
                'address' => $order->address,
                'max_amount' => $order->max_amount,
                'files_count' => $order->files_count,
                'files' => $order->files->map(function ($file) {
                    return [
                        'id' => $file->id,
                        'name' => $file->name,
                        'url' => $file->url,
                        'path' => $file->path,
                    ];
                }),
                'author' => $order->author ? [
                    'id' => $order->author->id,
                    'name' => $order->author->name,
                    'avatar' => $order->author->avatar,
                    'customer_rating' => $order->author->customer_rating,
                    'customer_reviews_count' => $order->author->customer_reviews_count,
                    'customer_orders_count' => $order->author->customer_orders_count,
                ] : null,
                'status' => $order->status,
                'created_at' => $order->created_at,
                'updated_at' => $order->updated_at,
            ];
        });

        return response()->json([
            'success' => true,
            'result' => $result,
            'pagination' => [
                'current_page' => $orders->currentPage(),
                'total_pages' => $orders->lastPage(),
                'total_items' => $orders->total(),
                'per_page' => $orders->perPage(),
                'has_more' => $orders->hasMorePages(),
            ],
        ]);
    }

    public function active(): JsonResponse
    {
        $user = auth()->user();
        $showArchived = request()->get('archived', false); // New parameter for archived orders

        if ($user->type === Type::Customer->value) {
            $statusFilter = $showArchived 
                ? [Status::Closed->value, Status::Completed->value]
                : Status::activeStatuses();

            $ordersQuery = Order::query()
                ->where('author_id', $user->id)
                ->whereIn('status', $statusFilter)
                ->where('customer_archived', false) // Исключаем архивированные заказчиком заказы
                ->orderBy($showArchived ? 'updated_at' : 'created_at', 'desc')
                ->withCount([
                    'files', 
                    'orderResponses',
                    'orderResponses as active_responses_count' => function ($query) {
                        $query->where('status', '!=', 1); // Исключаем отклоненные отклики (статус 1)
                    }
                ]);
        } elseif ($user->type === Type::Executor->value) {
            //-- Показываем заказы где исполнитель откликнулся ИЛИ назначен исполнителем
            $ordersQuery = Order::query()
                ->leftJoin('order_responses', function($join) use ($user) {
                    $join->on('orders.id', '=', 'order_responses.order_id')
                         ->where('order_responses.executor_id', '=', $user->id)
                         ->where('order_responses.status', '!=', \App\Enums\Order\ResponseStatus::Deleted->value); // ✅ Исключаем удаленные отклики
                })
                ->where(function (Builder $builder) use ($user) {
                    $builder->where('orders.executor_id', $user->id) // Назначен исполнителем
                        ->orWhereNotNull('order_responses.id'); // ИЛИ есть активный отклик от этого исполнителя
                })
                ->whereIn('orders.status', Status::activeStatuses())
                ->where('orders.executor_archived', false) // Исключаем архивированные исполнителем заказы
                ->select('orders.*', 'order_responses.status as response_status') // Добавляем статус отклика
                ->orderByRaw('CASE WHEN order_responses.status=' . ResponseStatus::ContactReceived->value . ' THEN 0
                    WHEN orders.status=' . Status::Rejected->value . ' THEN 0
                    WHEN orders.status=' . Status::InWork->value . ' THEN 1
                    WHEN orders.status=' . Status::AwaitingConfirmation->value . ' THEN 1
                    ELSE 2 END ASC')
                ->orderBy('orders.created_at')
                ->withCount(['files', 'orderResponses']);
        }

        return response()->json([
            'success' => true,
            'result' => $ordersQuery === null
                ? []
                : $ordersQuery
                    ->with(['files', 'author'])
                    ->get()
                    ->map(function (Order $order) {
                        $hasReceivedContacts = isset($order->response_status) && 
                            in_array($order->response_status, [
                                ResponseStatus::ContactReceived->value,
                                ResponseStatus::ContactOpenedByExecutor->value,
                                ResponseStatus::OrderReceived->value,
                                ResponseStatus::TakenIntoWork->value
                            ]);
                        
                        // ✅ Добавляем флаг hasResponded и user_response_status для фронтенда
                        $hasResponded = isset($order->response_status);
                        $userResponseStatus = $order->response_status ?? null;
                        
                        return [
                            'id' => $order->id,
                            'title' => $order->title,
                            'work_direction' => $order->work_direction,
                            'work_direction_label' => $this->getWorkDirectionLabel($order->work_direction),
                            'work_direction_icon' => $this->getWorkDirectionIcon($order->work_direction),
                            'work_type' => $order->work_type,
                            'work_type_label' => $this->getWorkTypeLabel($order->work_type),
                            'work_type_icon' => $this->getWorkTypeIcon($order->work_type),
                            'description' => $order->description,
                            'city' => $order->city,
                            'address' => $order->address,
            
                            'date_type' => $order->date_type,
                            'work_date' => $order->work_date ? $order->work_date->format('Y-m-d') : null,
                            'max_amount' => $order->max_amount,
                            'status' => $order->status,
                            'files_count' => $order->files_count,
                            'responses_count' => $order->active_responses_count ?? $order->order_responses_count,
                            'files' => $order->files->map(function ($file) {
                                return [
                                    'id' => $file->id,
                                    'name' => $file->name,
                                    'url' => $file->url,
                                    'path' => $file->path,
                                ];
                            }),
                            'author' => $order->author ? [
                                'id' => $order->author->id,
                                'name' => $order->author->name,
                                'avatar' => $order->author->avatar,
                                'customer_rating' => $order->author->customer_rating,
                                'customer_reviews_count' => $order->author->customer_reviews_count,
                                'customer_orders_count' => $order->author->customer_orders_count,
                            ] : null,
                            'status' => $order->status,
                            'completed_by_executor' => $order->completed_by_executor,
                            'completed_by_customer' => $order->completed_by_customer,
                            'contacts_received' => $hasReceivedContacts, // Новое поле для уведомлений
                            
                            // ✅ Добавляем поля для фронтенда (MyOrdersExecutor)
                            'hasResponded' => $hasResponded,
                            'user_response_status' => $userResponseStatus,
                            
                            'created_at' => $order->created_at,
                            'updated_at' => $order->updated_at,
                        ];
                    }),
        ]);
    }

    /**
     * Получить архив завершенных заказов
     * @return JsonResponse
     */
    public function archived(): JsonResponse
    {
        $user = auth()->user();
        
        // Архивные статусы: Rejected, Closed, Completed, Deleted, MediatorArchived
        $archivedStatuses = Status::archivedStatuses();

        if ($user->type === Type::Customer->value) {
            // Для заказчиков - показываем заказы которые они создали
            $ordersQuery = Order::query()
                ->where('author_id', $user->id)
                ->where(function (Builder $builder) use ($archivedStatuses) {
                    // Показываем либо архивные статусы, либо принудительно архивированные заказчиком
                    $builder->whereIn('status', $archivedStatuses)
                        ->orWhere('customer_archived', true);
                })
                ->orderBy('updated_at', 'desc')
                ->withCount(['files', 'orderResponses'])
                ->with(['author:id,name,avatar,customer_rating,customer_reviews_count,customer_orders_count']);
        } elseif ($user->type === Type::Executor->value) {
            // Для исполнителей - показываем заказы где они были исполнителями
            $ordersQuery = Order::query()
                ->where('executor_id', $user->id)
                ->where(function (Builder $builder) use ($archivedStatuses) {
                    // Показываем либо архивные статусы, либо принудительно архивированные исполнителем
                    $builder->whereIn('status', $archivedStatuses)
                        ->orWhere('executor_archived', true);
                })
                ->orderBy('updated_at', 'desc')
                ->withCount(['files', 'orderResponses'])
                ->with(['author:id,name,avatar,customer_rating,customer_reviews_count,customer_orders_count']);
        } else {
            // Для других типов пользователей - пустой результат
            return response()->json([
                'success' => true,
                'result' => [],
                'pagination' => [
                    'current_page' => 1,
                    'total_pages' => 1,
                    'total_items' => 0,
                    'per_page' => 20,
                ],
            ]);
        }

        $orders = $ordersQuery->paginate(20);

        return response()->json([
            'success' => true,
            'result' => $orders->items(),
            'pagination' => [
                'current_page' => $orders->currentPage(),
                'total_pages' => $orders->lastPage(),
                'total_items' => $orders->total(),
                'per_page' => $orders->perPage(),
            ],
        ]);
    }

    /**
     * Создать новый заказ
     * @param StoreRequest $request
     * @return JsonResponse
     * @throws Throwable
     */
    public function store(StoreRequest $request): JsonResponse
    {
        DB::beginTransaction();
        try {
            throw_if(
                auth()->user()->type !== Type::Customer->value,
                AccessDeniedHttpException::class,
                __('order.customer.only_author_can_create')
            );

            $data = $request->validated();

            // Убираем attachments из основных данных
            if (key_exists('attachments', $data)) {
                unset($data['attachments']);
            }

            // Обработка дат в зависимости от date_type
            $this->processDates($data);

            // Установка системных полей
            $data['author_id'] = auth()->user()->id;
            $data['status'] = Status::SearchExecutor->value;

            $order = Order::create($data);

            // Обработка вложений
            if ($request->has('attachments')) {
                foreach ($request->post('attachments') as $fileId) {
                    $order->attachments()->create([
                        'file_id' => $fileId,
                    ]);
                }
            }

            // Отправляем уведомление о создании заказа
            $notificationService = app(\App\Services\OrderStatusNotificationService::class);
            $notificationService->sendOrderStatusNotification($order, null, Status::SearchExecutor->value);

            DB::commit();
        } catch (Throwable $exception) {
            DB::rollBack();

            throw $exception;
        }

        return response()->json([
            'success' => true,
            'result' => $order->load('files'),
        ]);
    }

    /**
     * Обработка дат для заказа (упрощенная версия - только дата начала)
     * @param array &$data
     */
    private function processDates(array &$data): void
    {
        // Теперь всегда single, дата обязательна
        $data['date_type'] = 'single';
        
        // Конвертируем work_date если нужно
        if (isset($data['work_date'])) {
            // Если пришла в формате DD.MM.YYYY
            if (preg_match('/^\d{2}\.\d{2}\.\d{4}$/', $data['work_date'])) {
                $workDate = \DateTime::createFromFormat('d.m.Y', $data['work_date']);
                $data['work_date'] = $workDate ? $workDate->format('Y-m-d') : null;
            }
            // Иначе предполагаем что уже в формате YYYY-MM-DD или ISO (Y-m-d)
        }
    }

    /**
     * Получить заказ по ID
     * @param int $id
     * @return JsonResponse
     */
    public function show(int $id): JsonResponse
    {
        $order = Order::with(['files', 'author', 'mediator'])
            ->findOrFail($id);
        $user = auth()->user();

        $result = [
            'id' => $order->id,
            'title' => $order->title,
            'work_direction' => $order->work_direction,
                        'work_direction_label' => $this->getWorkDirectionLabel($order->work_direction),
            'work_direction_icon' => $this->getWorkDirectionIcon($order->work_direction),
            'work_type' => $order->work_type,
            'work_type_label' => $this->getWorkTypeLabel($order->work_type),
            'work_type_icon' => $this->getWorkTypeIcon($order->work_type),
            'description' => $order->description,
            'city' => $order->city,
            'address' => $order->address,

            
            // Поля даты и времени (упрощенная версия)
            'date_type' => $order->date_type,
            'work_date' => $order->work_date ? $order->work_date->format('Y-m-d') : null,
            
            // Дополнительные поля жилья
            'latitude' => $order->latitude,
            'longitude' => $order->longitude,
            'housing_type' => $order->housing_type,
            'housing_type_label' => $this->getHousingOptionLabel('housing_type', $order->housing_type),
            'ceiling_height' => $order->ceiling_height,
            'total_area' => $order->total_area,
            'max_amount' => $order->max_amount,
            'status' => $order->status,
            'files' => $order->files->map(function ($file) {
                return [
                    'id' => $file->id,
                    'name' => $file->name,
                    'url' => $file->url,
                    'path' => $file->path,
                ];
            }),
            'author' => $order->author ? [
                'id' => $order->author->id,
                'name' => $order->author->name,
                'avatar' => $order->author->avatar,
                'contact_data' => $order->author->contact_data,
                'customer_rating' => $order->author->customer_rating,
                'customer_reviews_count' => $order->author->customer_reviews_count,
                'customer_orders_count' => $order->author->customer_orders_count,
            ] : null,
            'author_id' => $order->author_id,
            'executor_id' => $order->executor_id,
            'mediator_id' => $order->mediator_id,
            'completed_by_executor' => $order->completed_by_executor,
            'completed_by_customer' => $order->completed_by_customer,
            'executor_archived' => $order->executor_archived,
            'customer_archived' => $order->customer_archived,
            'mediator_id' => $order->mediator_id,
            'mediator' => $order->mediator ? [
                'id' => $order->mediator->id,
                'name' => $order->mediator->name,
                'avatar' => $order->mediator->avatar,
                'type' => $order->mediator->type,
                'phone' => $order->mediator->phone,
                'email' => $order->mediator->email,
            ] : null,
            'created_at' => $order->created_at,
            'updated_at' => $order->updated_at,
        ];
        
        $result['additional'] = null;

        if ($user->type === Type::Executor->value) {
            $orderResponse = $order->orderResponses()
                ->where('executor_id', $user->id)
                ->first();

            $result['additional']['response'] = $orderResponse !== null ?
                ['id' => $orderResponse->id, 'status' => $orderResponse->status,]
                : null;
            
            // ✅ Добавляем hasResponded и user_response_status для консистентности с endpoint /orders/active
            $result['hasResponded'] = $orderResponse !== null;
            $result['user_response_status'] = $orderResponse ? $orderResponse->status : null;
            
            $result['additional']['contacts'] = null;
            if ($orderResponse !== null && in_array($orderResponse->status, ResponseStatus::showContactData())) {
                $result['additional']['contacts'] = $order->author->contact_data;
            }
        } elseif ($user->type === Type::Customer->value && $user->id === $order->author_id) {
            // Для заказчика показываем контакты исполнителя только если он отправил свои контакты
            if ($order->executor_id) {
                $executorResponse = $order->orderResponses()
                    ->where('executor_id', $order->executor_id)
                    ->first();
                
                $result['additional']['executor_response'] = $executorResponse !== null ?
                    ['id' => $executorResponse->id, 'status' => $executorResponse->status,]
                    : null;
                
                $result['additional']['executor_contacts'] = null;
                if ($executorResponse !== null && in_array($executorResponse->status, ResponseStatus::showExecutorContactData())) {
                    $result['additional']['executor_contacts'] = $order->executor->contact_data;
                }
            }
            
            // Загружаем все отклики для заказчика
            $responses = $order->orderResponses()
                ->with(['executor'])
                ->get()
                ->map(function ($response) {
                    $executor = $response->executor;
                    return [
                        'id' => $response->id,
                        'status' => $response->status,
                        'message' => $response->message,
                        'created_at' => $response->created_at,
                        'executor' => $executor ? [
                            'id' => $executor->id,
                            'name' => $executor->name,
                            'avatar' => $executor->avatar,
                            'type' => $executor->type,
                            'phone' => $executor->phone,
                            'email' => $executor->email,
                            'orders_count' => $executor->orders_count ?? 0,
                            'average_rating' => $executor->average_rating ?? 0,
                            'reviews_count' => $executor->reviews_count ?? 0,
                        ] : null,
                        'user' => $executor ? [
                            'id' => $executor->id,
                            'name' => $executor->name,
                            'avatar' => $executor->avatar,
                            'type' => $executor->type,
                            'phone' => $executor->phone,
                            'email' => $executor->email,
                            'orders_count' => $executor->orders_count ?? 0,
                            'average_rating' => $executor->average_rating ?? 0,
                            'reviews_count' => $executor->reviews_count ?? 0,
                        ] : null,
                    ];
                });
            
            $result['responses'] = $responses;
            
            // Добавляем информацию о медиаторе для отображения плашки ВИП
            if ($order->mediator_id) {
                $result['additional']['mediator_info'] = [
                    'mediator_id' => $order->mediator_id,
                    'has_mediator' => true
                ];
            }
        } elseif ($user->type === Type::Mediator->value && $order->mediator_id === $user->id) {
            // Для посредника показываем всю доступную информацию
            $result['additional']['mediator_data'] = [
                'step' => $order->mediator_step,
                'commission' => $order->mediator_commission,
                'executor_cost' => $order->executor_cost,
                'margin' => $order->mediator_margin,
                'deadline' => $order->project_deadline,
                'notes' => $order->mediator_notes,
            ];
            
            // Показываем контакты исполнителя если есть
            if ($order->executor_id) {
                $result['additional']['executor_contacts'] = $order->executor->contact_data;
            }
        }

        // Добавляем potential_commission для посредников
        if ($user->type === Type::Mediator->value) {
            $mediatorService = app(\App\Services\MediatorService::class);
            $result['potential_commission'] = $mediatorService->calculateCommission($order, $user);
        }

        return response()->json([
            'success' => true,
            'result' => $result,
        ]);
    }

    /**
     * Обновить заказ
     * @param UpdateRequest $request
     * @return JsonResponse
     * @throws Throwable
     */
    public function update(UpdateRequest $request): JsonResponse
    {
        DB::beginTransaction();
        try {
            throw_if(
                auth()->user()->type !== Type::Customer->value,
                AccessDeniedHttpException::class,
                __('order.customer.only_author_can_create')
            );

            $order = Order::query()
                ->where('id', $request->route('id'))
                ->where('author_id', auth()->user()->id)
                ->firstOrFail();

            $data = $request->validated();

            if (key_exists('attachments', $data)) {
                unset($data['attachments']);
            }

            // Handle status changes by customer
            $oldStatus = $order->status;
            $newStatus = $data['status'] ?? $oldStatus;
            
            // Validate status transitions for customers
            if (isset($data['status']) && $data['status'] != $oldStatus) {
                $this->validateCustomerStatusTransition($order, $oldStatus, $newStatus);
            }

            $order->update($data);

            // Send notifications for status changes
            if ($newStatus != $oldStatus) {
                $this->handleStatusChangeNotifications($order, $oldStatus, $newStatus);
            }

            if ($request->has('attachments')) {
                // Удаляем старые файлы
                foreach ($order->attachments as $attachment) {
                    $attachment->delete();
                }

                // Сохраняем новые файлы
                foreach ($request->post('attachments') as $fileId) {
                    $order->attachments()->create([
                        'file_id' => $fileId,
                    ]);
                }
            }

            DB::commit();
        } catch (Throwable $exception) {
            DB::rollBack();

            throw $exception;
        }

        return response()->json([
            'success' => true,
            'result' => $order->load('files'),
        ]);
    }

    /**
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function cancel(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->id !== $order->author_id || $user->type !== Type::Customer->value,
            AccessDeniedHttpException::class,
            __('order.customer.only_author_can_cancel')
        );

        throw_if(
            !in_array($order->status, [Status::SearchExecutor->value, Status::SelectingExecutor->value, Status::Cancelled->value,]),
            BadRequestHttpException::class,
            __('order.status.cannot_cancel')
        );

        $oldStatus = $order->status;
        
        // EDGE CASE: Сбрасываем флаги завершения при отмене заказа
        $order->updateOrFail([
            'status' => Status::Cancelled->value,
            'completed_by_executor' => false,
            'completed_by_customer' => false,
            'executor_completed_at' => null,
            'customer_completed_at' => null,
        ]);

        // Отправляем уведомление о смене статуса
        $notificationService = app(\App\Services\OrderStatusNotificationService::class);
        $notificationService->sendOrderStatusNotification($order, $oldStatus, Status::Cancelled->value);

        return response()->json([
            'success' => true,
        ]);
    }



    /**
     * Завершить заказ исполнителем
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function complete(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Executor->value,
            AccessDeniedHttpException::class,
            __('order.executor.only_executor_can_complete_order')
        );

        throw_if(
            $order->executor_id !== $user->id,
            AccessDeniedHttpException::class,
            __('order.executor.only_executor_can_complete_order')
        );

        throw_if(
            !in_array($order->status, [Status::InWork->value, Status::Rejected->value]),
            BadRequestHttpException::class,
            __('order.executor.order_must_be_in_work')
        );

        // EDGE CASE: Проверяем что исполнитель еще не завершал заказ
        throw_if(
            $order->completed_by_executor,
            BadRequestHttpException::class,
            'You have already completed this order. Waiting for customer completion.'
        );

        $oldStatus = $order->status;
        
        // Отмечаем что исполнитель завершил заказ и архивируем для исполнителя
        $order->updateOrFail([
            'completed_by_executor' => true,
            'executor_completed_at' => now(),
            'executor_archived' => true, // Архивируем для исполнителя сразу
        ]);
        
        // Получаем свежие данные из базы после обновления
        $order->refresh();
        
        // Если обе стороны завершили заказ - переводим в статус Completed
        if ($order->completed_by_executor && $order->completed_by_customer) {
            $order->updateOrFail([
                'status' => Status::Completed->value,
            ]);
            $finalStatus = Status::Completed->value;
            
            // НОВОЕ: Освобождаем средства из escrow исполнителю
            if ($order->escrow_status === 'held' && $order->payment_held > 0) {
                try {
                    $walletService = app(\App\Services\WalletService::class);
                    $walletService->releaseFunds($order);
                } catch (\Exception $e) {
                    \Log::error('Failed to release escrow funds', [
                        'order_id' => $order->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }
        } else {
            // Если только исполнитель завершил - ждем завершения от заказчика
            $order->updateOrFail([
                'status' => Status::AwaitingConfirmation->value,
            ]);
            $finalStatus = Status::AwaitingConfirmation->value;
        }

        // Отправляем уведомление заказчику о завершении работы исполнителем
        if ($order->author) {
            // Получаем язык пользователя для локализации
            $userLang = $order->author->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.order_status.work_completed.customer_title');
            $message = __('notification.order_status.work_completed.customer_message', [
                'executor_name' => $user->name,
                'order_title' => $order->title
            ]);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $order->author->id,
                'data' => json_encode([
                    'type' => 'work_completed',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'executor_id' => $user->id,
                    'executor_name' => $user->name,
                ]),
                'read_at' => null,
            ]);
        }

        // Отправляем уведомление о смене статуса
        $notificationService = app(\App\Services\OrderStatusNotificationService::class);
        $notificationService->sendOrderStatusNotification($order, $oldStatus, $finalStatus);

        return response()->json([
            'success' => true,
        ]);
    }

    /**
     * Принять работы по заказу заказчиком
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function accept(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Customer->value || $user->id !== $order->author_id,
            AccessDeniedHttpException::class,
            __('order.customer.only_author_can_accept_work')
        );

        throw_if(
            !in_array($order->status, [Status::InWork->value, Status::AwaitingConfirmation->value]),
            BadRequestHttpException::class,
            __('order.customer.order_must_be_in_work_or_awaiting_confirmation')
        );

        $oldStatus = $order->status;
        
        // Отмечаем что заказчик принял работу (эквивалент завершения) и архивируем для заказчика
        $order->updateOrFail([
            'completed_by_customer' => true,
            'customer_completed_at' => now(),
            'customer_archived' => true, // Архивируем для заказчика сразу
        ]);
        
        // Получаем свежие данные из базы
        $order->refresh();
        
        // Если обе стороны завершили - переводим в Completed, иначе в Closed
        if ($order->completed_by_executor && $order->completed_by_customer) {
            $order->updateOrFail([
                'status' => Status::Completed->value,
            ]);
            $finalStatus = Status::Completed->value;
            
            // НОВОЕ: Освобождаем средства из escrow исполнителю
            if ($order->escrow_status === 'held' && $order->payment_held > 0) {
                try {
                    $walletService = app(\App\Services\WalletService::class);
                    $walletService->releaseFunds($order);
                } catch (\Exception $e) {
                    \Log::error('Failed to release escrow funds on accept', [
                        'order_id' => $order->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }
        } else {
            $order->updateOrFail([
                'status' => Status::Closed->value,
            ]);
            $finalStatus = Status::Closed->value;
        }

        // Отправляем уведомление исполнителю о принятии работы
        if ($order->executor) {
            // Получаем язык пользователя для локализации
            $userLang = $order->executor->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.order_status.work_accepted.executor_title');
            $message = __('notification.order_status.work_accepted.executor_message', [
                'order_title' => $order->title,
                'customer_name' => $user->name
            ]);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $order->executor->id,
                'data' => json_encode([
                    'type' => 'work_accepted',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление исполнителю
            broadcast(new \App\Events\UserNotificationEvent(
                'work_accepted',
                $title,
                $message,
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ],
                $order->executor->id
            ));
        }

        // Отправляем уведомление о смене статуса
        $notificationService = app(\App\Services\OrderStatusNotificationService::class);
        $notificationService->sendOrderStatusNotification($order, $oldStatus, $finalStatus);

        return response()->json([
            'success' => true,
        ]);
    }

    /**
     * Отклонить работы по заказу заказчиком
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function reject(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Customer->value || $user->id !== $order->author_id,
            AccessDeniedHttpException::class,
            __('order.customer.only_author_can_reject_work')
        );

        throw_if(
            !in_array($order->status, [Status::InWork->value, Status::AwaitingConfirmation->value]),
            BadRequestHttpException::class,
            __('order.customer.order_must_be_in_work_or_awaiting_confirmation')
        );

        $oldStatus = $order->status;
        
        // EDGE CASE: Сбрасываем флаги завершения при отклонении работы и архивируем для заказчика
        $order->updateOrFail([
            'status' => Status::Rejected->value,
            'completed_by_executor' => false,
            'completed_by_customer' => true, // Заказчик завершил (через отклонение)
            'customer_completed_at' => now(),
            'executor_completed_at' => null,
            'customer_archived' => true, // Архивируем для заказчика сразу
        ]);

        // Отправляем уведомление исполнителю об отклонении работы
        if ($order->executor) {
            // Получаем язык пользователя для локализации
            $userLang = $order->executor->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.order_status.work_rejected.executor_title');
            $message = __('notification.order_status.work_rejected.executor_message', [
                'order_title' => $order->title,
                'customer_name' => $user->name
            ]);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $order->executor->id,
                'data' => json_encode([
                    'type' => 'work_rejected',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление исполнителю
            broadcast(new \App\Events\UserNotificationEvent(
                'work_rejected',
                $title,
                $message,
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ],
                $order->executor->id
            ));
        }

        // Отправляем уведомление о смене статуса
        $notificationService = app(\App\Services\OrderStatusNotificationService::class);
        $notificationService->sendOrderStatusNotification($order, $oldStatus, Status::Rejected->value);

        return response()->json([
            'success' => true,
        ]);
    }

    /**
     * Завершить заказ заказчиком
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function completeByCustomer(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Customer->value || $user->id !== $order->author_id,
            AccessDeniedHttpException::class,
            __('order.customer.only_author_can_complete_order')
        );

        throw_if(
            !in_array($order->status, [Status::InWork->value, Status::AwaitingConfirmation->value]),
            BadRequestHttpException::class,
            'Order must be in work or awaiting confirmation'
        );

        // EDGE CASE: Проверяем что заказчик еще не завершал заказ
        throw_if(
            $order->completed_by_customer,
            BadRequestHttpException::class,
            'You have already completed this order. Waiting for executor completion.'
        );

        $oldStatus = $order->status;
        
        // Отмечаем что заказчик завершил заказ и архивируем для заказчика
        $order->updateOrFail([
            'completed_by_customer' => true,
            'customer_completed_at' => now(),
            'customer_archived' => true, // ✅ Архивируем для заказчика сразу
        ]);
        
        // Получаем свежие данные из базы после обновления
        $order->refresh();
        
        // Если обе стороны завершили заказ - переводим в статус Completed
        if ($order->completed_by_executor && $order->completed_by_customer) {
            $order->updateOrFail([
                'status' => Status::Completed->value,
            ]);
            $finalStatus = Status::Completed->value;
        } else {
            // Если только заказчик завершил - ждем завершения от исполнителя
            $order->updateOrFail([
                'status' => Status::AwaitingConfirmation->value,
            ]);
            $finalStatus = Status::AwaitingConfirmation->value;
        }

        // Отправляем уведомление исполнителю о завершении заказчиком
        if ($order->executor) {
            // Получаем язык пользователя для локализации
            $userLang = $order->executor->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.order_status.customer_completed_order.executor_title');
            $message = $finalStatus === Status::Completed->value 
                ? __('notification.order_status.customer_completed_order.executor_message_completed', [
                    'order_title' => $order->title,
                    'customer_name' => $user->name
                  ])
                : __('notification.order_status.customer_completed_order.executor_message_pending', [
                    'order_title' => $order->title,
                    'customer_name' => $user->name
                  ]);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $order->executor->id,
                'data' => json_encode([
                    'type' => 'customer_completed_order',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление исполнителю
            broadcast(new \App\Events\UserNotificationEvent(
                'customer_completed_order',
                $title,
                $message,
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'customer_id' => $user->id,
                    'customer_name' => $user->name,
                ],
                $order->executor->id
            ));
        }

        // Отправляем уведомление о смене статуса
        $notificationService = app(\App\Services\OrderStatusNotificationService::class);
        $notificationService->sendOrderStatusNotification($order, $oldStatus, $finalStatus);

        return response()->json([
            'success' => true,
        ]);
    }

    /**
     * Архивировать заказ исполнителем принудительно
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function archiveByExecutor(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Executor->value,
            AccessDeniedHttpException::class,
            'Only executors can archive orders'
        );

        // Проверяем, что исполнитель либо выбран для заказа, либо откликнулся на него
        $isSelectedExecutor = $order->executor_id === $user->id;
        $hasResponse = $order->orderResponses()->where('executor_id', $user->id)->exists();
        
        throw_if(
            !$isSelectedExecutor && !$hasResponse,
            AccessDeniedHttpException::class,
            'You can only archive orders you responded to or are assigned to'
        );

        // Убираем проверку статуса - разрешаем архивацию на любом этапе
        // Исполнитель может архивировать заказ на любом этапе взаимодействия

        $order->updateOrFail([
            'executor_archived' => true,
        ]);

        \Log::info('Order archived by executor', [
            'order_id' => $order->id,
            'executor_id' => $user->id,
            'order_status' => $order->status,
            'is_selected_executor' => $isSelectedExecutor,
            'has_response' => $hasResponse,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order archived successfully'
        ]);
    }

    /**
     * Архивировать заказ заказчиком принудительно
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function archiveByCustomer(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Customer->value,
            AccessDeniedHttpException::class,
            'Only customers can archive their orders'
        );

        throw_if(
            $order->author_id !== $user->id,
            AccessDeniedHttpException::class,
            'You can only archive your own orders'
        );

        throw_if(
            $order->status !== Status::AwaitingConfirmation->value,
            BadRequestHttpException::class,
            'Order can only be archived when awaiting confirmation'
        );

        // Просто помечаем как архивированный заказчиком, не меняя статус
        $order->updateOrFail([
            'customer_archived' => true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order archived successfully'
        ]);
    }

    /**
     * Возврат заказа из архива исполнителем
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function unarchiveByExecutor(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Executor->value,
            AccessDeniedHttpException::class,
            'Only executors can unarchive orders'
        );

        // Проверяем, что исполнитель либо выбран для заказа, либо откликнулся на него
        $isSelectedExecutor = $order->executor_id === $user->id;
        $hasResponse = $order->orderResponses()->where('executor_id', $user->id)->exists();
        
        throw_if(
            !$isSelectedExecutor && !$hasResponse,
            AccessDeniedHttpException::class,
            'You can only unarchive orders you responded to or are assigned to'
        );

        // Убираем флаг архивации исполнителя
        $order->updateOrFail([
            'executor_archived' => false,
        ]);

        \Log::info('Order unarchived by executor', [
            'order_id' => $order->id,
            'executor_id' => $user->id,
            'order_status' => $order->status,
            'is_selected_executor' => $isSelectedExecutor,
            'has_response' => $hasResponse,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order returned from archive successfully'
        ]);
    }

    /**
     * Возврат заказа из архива заказчиком
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function unarchiveByCustomer(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Customer->value,
            AccessDeniedHttpException::class,
            'Only customers can unarchive their orders'
        );

        throw_if(
            $order->author_id !== $user->id,
            AccessDeniedHttpException::class,
            'You can only unarchive your own orders'
        );

        // Убираем флаг архивации заказчика
        $order->updateOrFail([
            'customer_archived' => false,
        ]);

        \Log::info('Order unarchived by customer', [
            'order_id' => $order->id,
            'customer_id' => $user->id,
            'order_status' => $order->status,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order returned from archive successfully'
        ]);
    }

    /**
     * Отказаться от заказа исполнителем
     * @param int $id
     * @return JsonResponse
     * @throws Throwable
     */
    public function refuse(int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $user = auth()->user();

        throw_if(
            $user->type !== Type::Executor->value,
            AccessDeniedHttpException::class,
            'Only executors can refuse orders'
        );

        // Проверяем что пользователь связан с заказом (либо как executor_id, либо через order_responses)
        $isAssigned = $order->executor_id === $user->id;
        $hasResponse = $order->orderResponses()->where('executor_id', $user->id)->exists();
        
        throw_if(
            !$isAssigned && !$hasResponse,
            AccessDeniedHttpException::class,
            'You are not assigned to this order'
        );

        // Проверяем статус заказа (может быть как число, так и строка)
        $allowedStatuses = [
            Status::SelectingExecutor->value, // Исполнитель может отозвать отклик
            Status::InWork->value, 
            Status::AwaitingConfirmation->value,
            2, // SelectingExecutor как число
            4, // InWork как число
            5, // AwaitingConfirmation как число
            'selecting_executor', // как строка
            'in_work', // как строка
            'awaiting_confirmation' // как строка
        ];
        
        throw_if(
            !in_array($order->status, $allowedStatuses),
            BadRequestHttpException::class,
            "Order cannot be refused in current status: {$order->status}"
        );

        $oldStatus = $order->status;
        
        // Если заказ в работе - сбрасываем к дефолтному статусу и освобождаем лимит
        if (in_array($order->status, [Status::InWork->value, Status::AwaitingConfirmation->value, 4, 5])) {
            $order->updateOrFail([
                'status' => Status::SearchExecutor->value, // Сброс к дефолтному статусу
                'executor_id' => null,
            ]);
            
            // ⚠️ УДАЛЕНО: Больше НЕ уменьшаем счетчик заказов
            // Лиды (контакты) уже использованы и НЕ возвращаются при отказе
        }
        
        // Если заказ в статусе SelectingExecutor - отзываем отклик и сбрасываем статус
        if (in_array($order->status, [Status::SelectingExecutor->value, 2, 'selecting_executor'])) {
            $orderResponse = $order->orderResponses()->where('executor_id', $user->id)->first();
            if ($orderResponse) {
                $orderResponse->delete(); // Удаляем отклик
            }
            
            // Сбрасываем статус к дефолтному
            $order->updateOrFail([
                'status' => Status::SearchExecutor->value,
            ]);
        }

        // Отправляем уведомление заказчику об отказе исполнителя
        if ($order->author) {
            // Получаем язык пользователя для локализации
            $userLang = $order->author->settings?->localization ?? 'en-US';
            $lang = explode('-', $userLang)[0];
            $currentLocale = \Illuminate\Support\Facades\App::getLocale();
            \Illuminate\Support\Facades\App::setLocale($lang);

            $title = __('notification.order_status.executor_refused.customer_title');
            $message = __('notification.order_status.executor_refused.customer_message', [
                'executor_name' => $user->name,
                'order_title' => $order->title
            ]);

            \Illuminate\Support\Facades\App::setLocale($currentLocale);

            UserNotification::create([
                'user_id' => $order->author->id,
                'data' => json_encode([
                    'type' => 'executor_refused',
                    'title' => $title,
                    'message' => $message,
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                    'executor_id' => $user->id,
                    'executor_name' => $user->name,
                ]),
                'read_at' => null,
            ]);
        }

        // Отправляем уведомление о смене статуса
        $notificationService = app(\App\Services\OrderStatusNotificationService::class);
        $notificationService->sendOrderStatusNotification($order, $oldStatus, Status::SearchExecutor->value);

        return response()->json([
            'success' => true,
        ]);
    }

    //// Удалить заказ
    //public function destroy($id)
    //{
    //    $order = Order::findOrFail($id);

    //    // Удаляем файлы
    //    foreach ($order->attachments as $attachment) {
    //        Storage::disk('public')->delete($attachment->file_path);
    //        $attachment->delete();
    //    }

    //    $order->delete();
    //    return response()->json(null, 204);
    //}

    /**
     * Получить лейбл направления работ
     */
    private function getWorkDirectionLabel($directionId): ?string
    {
        if (!$directionId) {
            return null;
        }

        // Если пришел ID (новая структура)
        if (is_numeric($directionId)) {
            $direction = \App\Models\WorkDirection::find($directionId);
            if ($direction) {
                return $direction->getLocalizedName(app()->getLocale());
            }
        }

        // Если пришел ключ (старая структура - для обратной совместимости)
        $direction = WorkService::getDirectionByKey($directionId);
        if ($direction) {
            return $direction->getLocalizedName(app()->getLocale());
        }

        // Fallback для старых данных
        $translation = __('work.directions.' . $directionId);
        return $translation !== 'work.directions.' . $directionId 
            ? $translation 
            : ucfirst(str_replace('_', ' ', $directionId));
    }

    /**
     * Получить лейбл типа работ
     */
    private function getWorkTypeLabel($typeId): ?string
    {
        if (!$typeId) {
            return null;
        }

        // Если пришел ID (новая структура)
        if (is_numeric($typeId)) {
            $workType = \App\Models\WorkType::find($typeId);
            if ($workType) {
                return $workType->getLocalizedName(app()->getLocale());
            }
        }

        // Если пришел ключ (старая структура - для обратной совместимости)
        $workType = WorkService::getWorkTypeByKey($typeId);
        if ($workType) {
            return $workType->getLocalizedName(app()->getLocale());
        }

        // Fallback для старых данных
        $translation = __('work.types.' . $typeId);
        return $translation !== 'work.types.' . $typeId 
            ? $translation 
            : ucfirst(str_replace('_', ' ', $typeId));
    }

    /**
     * Получить лейбл опции жилья
     */
    private function getHousingOptionLabel(?string $type, ?string $key): ?string
    {
        if (!$type || !$key) {
            return null;
        }

        $option = \App\Models\HousingOption::where('type', $type)
            ->where('key', $key)
            ->where('is_active', true)
            ->first();

        if ($option) {
            return $option->getLocalizedLabel(app()->getLocale());
        }

        // Fallback для старых данных
        return ucfirst(str_replace('_', ' ', $key));
    }

    /**
     * Получить иконку направления работ
     */
    private function getWorkDirectionIcon($directionId): ?string
    {
        if (!$directionId) {
            return null;
        }

        // Если пришел ID (новая структура)
        if (is_numeric($directionId)) {
            $direction = \App\Models\WorkDirection::find($directionId);
            return $direction ? $direction->icon : null;
        }

        // Если пришел ключ (старая структура - для обратной совместимости)
        $direction = WorkService::getDirectionByKey($directionId);
        return $direction ? $direction->icon : null;
    }

    /**
     * Получить иконку типа работ
     */
    private function getWorkTypeIcon($typeId): ?string
    {
        if (!$typeId) {
            return null;
        }

        // Если пришел ID (новая структура)
        if (is_numeric($typeId)) {
            $workType = \App\Models\WorkType::find($typeId);
            return $workType ? $workType->icon : null;
        }

        // Если пришел ключ (старая структура - для обратной совместимости)
        $workType = WorkService::getWorkTypeByKey($typeId);
        return $workType ? $workType->icon : null;
    }

    /**
     * Validate status transitions for customer
     */
    private function validateCustomerStatusTransition(Order $order, int $oldStatus, int $newStatus): void
    {
        // Define allowed transitions for customers
        $allowedTransitions = [
            // From InWork can go to:
            4 => [0, 6, 7], // SearchExecutor (return to search), Rejected (issues), Closed (complete)
            // From AwaitingConfirmation can go to:
            5 => [6, 7], // Rejected (issues), Closed (accept)
            // From Rejected can go to:
            6 => [0, 7], // SearchExecutor (return to search), Closed (accept anyway)
        ];

        if (isset($allowedTransitions[$oldStatus]) && 
            !in_array($newStatus, $allowedTransitions[$oldStatus])) {
            throw new \Symfony\Component\HttpKernel\Exception\BadRequestHttpException(
                "Invalid status transition from {$oldStatus} to {$newStatus}"
            );
        }
    }

    /**
     * Handle notifications for status changes
     */
    private function handleStatusChangeNotifications(Order $order, int $oldStatus, int $newStatus): void
    {
        $notificationService = app(\App\Services\OrderStatusNotificationService::class);
        
        // Send notification to executor if order returns to search
        if ($newStatus === 0 && $order->executor_id) {
            \App\Models\UserNotification::create([
                'user_id' => $order->executor_id,
                'data' => json_encode([
                    'type' => 'order_returned_to_search',
                    'title' => 'Order returned to search',
                    'message' => "The customer has returned order \"{$order->title}\" to search for performers",
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление исполнителю
            broadcast(new \App\Events\UserNotificationEvent(
                'order_returned_to_search',
                'Order returned to search',
                "The customer has returned order \"{$order->title}\" to search for performers",
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                ],
                $order->executor_id
            ));
        }
        
        // Send notification to executor if work is rejected
        if ($newStatus === 6 && $order->executor_id) {
            \App\Models\UserNotification::create([
                'user_id' => $order->executor_id,
                'data' => json_encode([
                    'type' => 'work_rejected',
                    'title' => 'Work needs improvement',
                    'message' => "The customer has requested improvements for order \"{$order->title}\"",
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                ]),
                'read_at' => null,
            ]);
            
            // Отправляем WebSocket уведомление исполнителю
            broadcast(new \App\Events\UserNotificationEvent(
                'work_rejected',
                'Work needs improvement',
                "The customer has requested improvements for order \"{$order->title}\"",
                [
                    'order_id' => $order->id,
                    'order_title' => $order->title,
                ],
                $order->executor_id
            ));
        }

        // Send standard status notification
        $notificationService->sendOrderStatusNotification($order, $oldStatus, $newStatus);
    }
}
