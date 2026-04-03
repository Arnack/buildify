<?php

namespace App\Orchid\Screens\Manager;

use App\Models\Manager;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Screen;
use Orchid\Screen\TD;
use Orchid\Support\Facades\Layout;
use Orchid\Support\Facades\Toast;

class ListScreen extends Screen
{
    /**
     * Fetch data to be displayed on the screen.
     */
    public function query(): iterable
    {
        return [
            'managers' => Manager::with('user')
                ->orderBy('total_commission_earned', 'desc')
                ->paginate()
        ];
    }

    /**
     * The name of the screen displayed in the header.
     */
    public function name(): ?string
    {
        return 'Managers Management';
    }

    /**
     * The screen's action buttons.
     */
    public function commandBar(): iterable
    {
        return [
            Link::make('Create Manager')
                ->icon('bs.plus-circle')
                ->route('platform.managers.create'),
        ];
    }

    /**
     * The screen's layout elements.
     */
    public function layout(): iterable
    {
        return [
            Layout::table('managers', [
                TD::make('id', 'ID')
                    ->sort()
                    ->width('80px'),

                TD::make('name', 'Name')
                    ->sort()
                    ->render(function (Manager $manager) {
                        return Link::make($manager->name)
                            ->route('platform.managers.edit', $manager->id);
                    }),

                TD::make('email', 'Email')
                    ->render(function (Manager $manager) {
                        return $manager->email;
                    }),

                TD::make('total_partners', 'Partners')
                    ->render(function (Manager $manager) {
                        return "{$manager->total_partners} ({$manager->active_partners} active)";
                    })
                    ->sort()
                    ->width('120px'),

                TD::make('base_commission', 'Commission')
                    ->render(function (Manager $manager) {
                        $activityRate = $manager->getActivityRate();
                        $tier = 'Base';
                        $rate = $manager->base_commission;
                        
                        if ($manager->total_partners_earnings >= $manager->tier3_threshold) {
                            $tier = 'Tier 3';
                            $rate = $manager->tier3_commission;
                        } elseif ($manager->total_partners_earnings >= $manager->tier2_threshold) {
                            $tier = 'Tier 2';
                            $rate = $manager->tier2_commission;
                        }
                        
                        $bonus = $activityRate >= $manager->activity_threshold ? "+{$manager->activity_bonus}%" : '';
                        
                        return "{$tier}: {$rate}% {$bonus}";
                    })
                    ->width('150px'),

                TD::make('total_commission_earned', 'Total Earned')
                    ->render(function (Manager $manager) {
                        return number_format($manager->total_commission_earned, 2) . ' AED';
                    })
                    ->sort()
                    ->width('120px'),

                TD::make('pending_commission', 'Pending')
                    ->render(function (Manager $manager) {
                        return number_format($manager->pending_commission, 2) . ' AED';
                    })
                    ->sort()
                    ->width('100px'),

                TD::make('is_active', 'Status')
                    ->render(function (Manager $manager) {
                        return $manager->is_active 
                            ? '<span class="badge bg-success">Active</span>'
                            : '<span class="badge bg-danger">Inactive</span>';
                    })
                    ->sort()
                    ->width('100px'),

                TD::make(__('Actions'))
                    ->align(TD::ALIGN_CENTER)
                    ->width('100px')
                    ->render(function (Manager $manager) {
                        return Link::make(__('Edit'))
                            ->route('platform.managers.edit', $manager->id)
                            ->icon('bs.pencil');
                    }),
            ])
        ];
    }

    /**
     * Удаление менеджера
     */
    public function remove(\Illuminate\Http\Request $request)
    {
        $managerId = $request->get('id');
        $manager = Manager::find($managerId);
        
        if (!$manager) {
            Toast::error('Manager not found');
            return;
        }

        // Проверяем, есть ли партнеры
        if ($manager->total_partners > 0) {
            Toast::error("Cannot delete manager. {$manager->total_partners} partners are assigned.");
            return;
        }

        try {
            \DB::beginTransaction();
            
            // Получаем связанного User
            $user = $manager->user;
            
            if ($user) {
                // Удаляем Partner профиль менеджера
                \App\Models\Partner::where('user_id', $user->id)->delete();
                
                // Удаляем User
                $user->delete();
            }
            
            // Удаляем Manager
            $manager->delete();
            
            \DB::commit();
            
            Toast::info('Manager and related records were removed');
        } catch (\Exception $e) {
            \DB::rollBack();
            Toast::error('Error deleting manager: ' . $e->getMessage());
        }
    }
}

