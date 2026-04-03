<?php

namespace App\Orchid\Layouts\Executor;

use App\Models\User;
use App\Models\UserWork;
use App\Models\WorkDirection;
use Orchid\Screen\Fields\CheckBox;
use Orchid\Screen\Fields\Group;
use Orchid\Screen\Fields\Label;
use Orchid\Screen\Layouts\Rows;

class WorkLayout extends Rows
{
    public function __construct()
    {
        $this->title = __('User works');
    }

    /**
     * @var User|null
     */
    private ?User $executor = null;

    protected function fields(): iterable
    {
        try {
            \Log::info('WorkLayout: Loading work categories');
            
            $this->executor = $this->query->get('executor');

            $result = [];

            $executorWorks = [];
            if ($this->executor !== null) {
                $executorWorks = $this->executor->works()->get()->map(function (UserWork $work) {
                    return $work->direction . '.' . $work->type;
                })->toArray();
            }

            // Оптимизированный запрос с eager loading
            $directions = WorkDirection::active()
                ->ordered()
                ->with(['activeWorkTypes' => function ($query) {
                    $query->orderBy('sort_order');
                }])
                ->get();
            
            \Log::info('WorkLayout: Loaded directions', [
                'count' => $directions->count(),
            ]);

            if ($directions->isEmpty()) {
                \Log::warning('WorkLayout: No active work directions found');
                $result[] = Label::make('no_directions')
                    ->title('No work categories available')
                    ->value('Please contact administrator to add work categories.');
                return $result;
            }
            
            foreach ($directions as $direction) {
                try {
                    $checkboxList = [];

                    // Добавляем заголовок категории отдельно
                    $result[] = Group::make([
                        Label::make('category_' . $direction->key)
                            ->title($direction->getLocalizedName('en'))
                            ->value('')
                    ])->fullWidth();

                    foreach ($direction->activeWorkTypes as $workType) {
                        try {
                            $checkbox = Checkbox::make('works.' . $direction->key . '.' . $workType->key)
                                ->value(in_array($direction->key . '.' . $workType->key, $executorWorks))
                                ->placeholder($workType->getLocalizedName('en'))
                                ->sendTrueOrFalse();

                            $checkboxList[] = $checkbox;
                        } catch (\Exception $e) {
                            \Log::error('WorkLayout: Error creating checkbox for work type', [
                                'direction' => $direction->key,
                                'work_type' => $workType->key ?? 'unknown',
                                'error' => $e->getMessage(),
                            ]);
                        }
                    }

                    if (empty($checkboxList)) {
                        continue;
                    }

                    // Разделяем чекбоксы на группы по 4 элемента для лучшего переноса
                    $chunkedCheckboxes = array_chunk($checkboxList, 4);
                    
                    foreach ($chunkedCheckboxes as $chunk) {
                        $result[] = Group::make($chunk)
                            ->fullWidth();
                    }
                } catch (\Exception $e) {
                    \Log::error('WorkLayout: Error processing direction', [
                        'direction' => $direction->key ?? 'unknown',
                        'error' => $e->getMessage(),
                    ]);
                }
            }

            \Log::info('WorkLayout: Successfully loaded work categories', [
                'fields_count' => count($result),
            ]);

            return $result;
        } catch (\Exception $e) {
            \Log::error('WorkLayout: Critical error loading work categories', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            
            return [
                Label::make('error')
                    ->title('Error loading work categories')
                    ->value('An error occurred. Please check logs or contact administrator.')
            ];
        }
    }
}
