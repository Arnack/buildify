<?php

namespace App\Http\Controllers;

use App\Enums\Users\Status;
use App\Enums\Users\Type;
use App\Enums\Users\VerificationStatus;
use App\Models\User;
use App\Services\WorkService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExecutorController extends Controller
{
    /**
     * Получить список исполнителей
     * @param Request $request
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        \Log::info('ExecutorController::index called', ['request_params' => $request->all()]);
        
        $query = User::query()
            ->where('type', Type::Executor->value)
            ->where('status', Status::Active->value); // только активные
        
        // Для медиаторов показываем всех активных исполнителей
        // Для обычных пользователей - только верифицированных
        $user = auth()->user();
        $isMediatorOrAdmin = $user && in_array($user->type, [Type::Mediator->value, Type::Admin->value]);
        
        if (!$isMediatorOrAdmin) {
            // Для обычных пользователей показываем только одобренных
            $query->where('verification_status', VerificationStatus::Approved->value);
        }
            
        \Log::info('Query built', [
            'executor_type' => Type::Executor->value,
            'status' => Status::Active->value,
            'is_mediator_or_admin' => $isMediatorOrAdmin,
            'verification_filter' => !$isMediatorOrAdmin ? 'Approved only' : 'All'
        ]);
        
        // Проверяем всех пользователей с типом executor для отладки
        $allExecutors = User::where('type', Type::Executor->value)->get();
        \Log::info('All executors (any status): ' . $allExecutors->count());
        if ($allExecutors->count() <= 10) {
            foreach ($allExecutors as $exec) {
                \Log::info("Executor: {$exec->name} (ID: {$exec->id}, Type: {$exec->type}, Status: {$exec->status}, Verification: {$exec->verification_status})");
            }
        }

        // Поиск по имени
        if ($request->has('search') && !empty($request->search)) {
            $query->where('name', 'LIKE', '%' . $request->search . '%');
        }

        // Фильтр по минимальному рейтингу
        if ($request->has('min_rating') && $request->min_rating > 0) {
            $query->where('average_rating', '>=', $request->min_rating);
        }

        // Сортировка
        $sortBy = $request->get('sort_by', 'name');
        $sortDirection = $request->get('sort_direction', 'asc');

        switch ($sortBy) {
            case 'rating':
                $query->orderBy('average_rating', $sortDirection);
                break;
            case 'orders_count':
                $query->withCount('executorOrders')
                      ->orderBy('executor_orders_count', $sortDirection);
                break;
            case 'name':
            default:
                $query->orderBy('name', $sortDirection);
                break;
        }

        // Загружаем связанные данные
        $query->withCount(['executorOrders', 'executorReviews'])
              ->with(['works']);

        $users = $query->get();
        \Log::info('Found users: ' . $users->count());
        
        $executors = $users->map(function (User $executor) {
            try {
                // Получаем категории работ исполнителя
                $categories = $executor->works->map(function ($work) {
                    try {
                        $directionLabel = $this->getWorkDirectionLabel($work->direction);
                        
                        if ($work->type && $work->type !== $work->direction) {
                            $typeLabel = $this->getWorkTypeLabel($work->type);
                            return $directionLabel . ' - ' . $typeLabel;
                        }
                        
                        return $directionLabel;
                    } catch (\Exception $e) {
                        \Log::error('Error processing work: ' . $e->getMessage());
                        return $work->direction . ' / ' . $work->type;
                    }
                })->unique()->values()->toArray();
            } catch (\Exception $e) {
                \Log::error('Error processing executor works: ' . $e->getMessage());
                $categories = [];
            }

            // Используем executor_rating если average_rating пустой
            $rating = $executor->average_rating ?? $executor->executor_rating ?? null;
            
            return [
                'id' => $executor->id,
                'name' => $executor->name,
                'email' => $executor->email,
                'phone' => $executor->phone,
                'avatar' => $executor->avatar,
                'average_rating' => $rating,
                'reviews_count' => $executor->executor_reviews_count,
                'orders_count' => $executor->executor_orders_count,
                'categories' => $categories,
                'created_at' => $executor->created_at->format('Y-m-d'),
            ];
        });

        \Log::info('Returning executors: ' . $executors->count());
        
        return response()->json([
            'success' => true,
            'result' => $executors,
        ]);
    }

    /**
     * Получить профиль исполнителя
     * @param int $id
     * @return JsonResponse
     */
    public function show(int $id): JsonResponse
    {
        $executor = User::where('type', Type::Executor->value)
            ->where('id', $id)
            ->withCount(['executorOrders', 'executorReviews'])
            ->with(['works', 'executorReviews.author', 'executorPortfolios', 'executorPortfolios.files.file'])
            ->first();

        if (!$executor) {
            return response()->json([
                'success' => false,
                'message' => 'Executor not found',
            ], 404);
        }

        // Получаем категории работ исполнителя
        $categories = $executor->works->map(function ($work) {
            $directionLabel = $this->getWorkDirectionLabel($work->direction);
            
            if ($work->type && $work->type !== $work->direction) {
                $typeLabel = $this->getWorkTypeLabel($work->type);
                return $directionLabel . ' - ' . $typeLabel;
            }
            
            return $directionLabel;
        })->unique()->values()->toArray();

        // Получаем последние отзывы
        $reviews = $executor->executorReviews->map(function ($review) {
            return [
                'id' => $review->id,
                'rating' => $review->rating,
                'text' => $review->text,
                'created_at' => $review->created_at->format('Y-m-d H:i'),
                'author' => [
                    'id' => $review->author->id,
                    'name' => $review->author->name,
                    'avatar' => $review->author->avatar,
                ],
            ];
        });

        // Получаем портфолио
        $portfolios = $executor->executorPortfolios->map(function ($portfolio) {
            return $this->formatPortfolioResponse($portfolio);
        });

        return response()->json([
            'success' => true,
            'result' => [
                'id' => $executor->id,
                'name' => $executor->name,
                'email' => $executor->email,
                'phone' => $executor->phone,
                'avatar' => $executor->avatar,
                'average_rating' => $executor->average_rating,
                'reviews_count' => $executor->executor_reviews_count,
                'orders_count' => $executor->executor_orders_count,
                'categories' => $categories,
                'reviews' => $reviews,
                'portfolios' => $portfolios,
                'created_at' => $executor->created_at->format('Y-m-d'),
            ],
        ]);
    }

    /**
     * Получить лейбл направления работ
     */
    private function getWorkDirectionLabel(string $directionKey): string
    {
        \Log::info('Getting direction label for: ' . $directionKey);
        $direction = WorkService::getDirectionByKey($directionKey);
        if ($direction) {
            $label = $direction->getLocalizedName(app()->getLocale());
            \Log::info('Found direction label: ' . $label);
            return $label;
        }
        \Log::warning('Direction not found for key: ' . $directionKey);

        // Fallback для старых данных
        $translation = __('work.directions.' . $directionKey);
        return $translation !== 'work.directions.' . $directionKey 
            ? $translation 
            : ucfirst(str_replace('_', ' ', $directionKey));
    }

    /**
     * Получить лейбл типа работ
     */
    private function getWorkTypeLabel(string $typeKey): string
    {
        \Log::info('Getting type label for: ' . $typeKey);
        $workType = WorkService::getWorkTypeByKey($typeKey);
        if ($workType) {
            $label = $workType->getLocalizedName(app()->getLocale());
            \Log::info('Found type label: ' . $label);
            return $label;
        }
        \Log::warning('Type not found for key: ' . $typeKey);

        // Fallback для старых данных
        $translation = __('work.types.' . $typeKey);
        return $translation !== 'work.types.' . $typeKey 
            ? $translation 
            : ucfirst(str_replace('_', ' ', $typeKey));
    }

    /**
     * Форматирование ответа для портфолио
     */
    private function formatPortfolioResponse($portfolio): array
    {
        $result = [
            'id' => $portfolio->id,
            'name' => $portfolio->name,
            'description' => $portfolio->description,
            'type' => $portfolio->type,
            'created_at' => $portfolio->created_at->toISOString(),
        ];

        if ($portfolio->isLinkType()) {
            $result['external_url'] = $portfolio->external_url;
        }

        if ($portfolio->isMediaType()) {
            $result['files'] = $portfolio->files->map(function ($portfolioFile) {
                return [
                    'id' => $portfolioFile->file->id,
                    'path' => $portfolioFile->file->url, // ← Полный URL
                    'name' => $portfolioFile->file->name,
                    'size' => $portfolioFile->file->size ?? null,
                    'sort_order' => $portfolioFile->sort_order,
                ];
            });
        }

        return $result;
    }
}