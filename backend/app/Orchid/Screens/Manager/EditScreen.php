<?php

namespace App\Orchid\Screens\Manager;

use App\Models\Manager;
use App\Models\Partner;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Fields\CheckBox;
use Orchid\Screen\Fields\Group;
use Orchid\Screen\Fields\Input;
use Orchid\Screen\Fields\Select;
use Orchid\Screen\Fields\TextArea;
use Orchid\Screen\Screen;
use Orchid\Support\Facades\Layout;
use Orchid\Support\Facades\Toast;

class EditScreen extends Screen
{
    /**
     * @var Manager
     */
    public $manager;

    /**
     * Fetch data to be displayed on the screen.
     */
    public function query(Manager $manager): iterable
    {
        if (!$manager->exists) {
            // Устанавливаем значения по умолчанию из конфига
            $manager->base_commission = config('partner.manager_base_rate', 10.00);
            $manager->tier2_threshold = config('partner.manager_tier2_threshold', 40000.00);
            $manager->tier2_commission = config('partner.manager_tier2_rate', 15.00);
            $manager->tier3_threshold = config('partner.manager_tier3_threshold', 120000.00);
            $manager->tier3_commission = config('partner.manager_tier3_rate', 20.00);
            $manager->activity_bonus = config('partner.manager_activity_bonus', 5.00);
            $manager->activity_threshold = config('partner.manager_activity_threshold', 70.00);
            $manager->is_active = true;
        }
        
        return [
            'manager' => $manager
        ];
    }

    /**
     * The name of the screen displayed in the header.
     */
    public function name(): ?string
    {
        return $this->manager->exists ? 'Edit Manager' : 'Create Manager';
    }

    /**
     * The screen's action buttons.
     */
    public function commandBar(): iterable
    {
        return [
            Button::make('Create Manager')
                ->icon('bs.check-circle')
                ->canSee(!$this->manager->exists)
                ->method('createOrUpdate'),

            Button::make('Update')
                ->icon('bs.check-circle')
                ->canSee($this->manager->exists)
                ->method('createOrUpdate'),

            Button::make('Remove')
                ->icon('bs.trash3')
                ->confirm(__('Are you sure you want to delete this manager?'))
                ->method('remove')
                ->canSee($this->manager->exists),
        ];
    }

    /**
     * The screen's layout elements.
     */
    public function layout(): iterable
    {
        return [
            Layout::rows([
                Group::make([
                    Input::make('manager.name')
                        ->title('Manager Name')
                        ->placeholder('Enter manager name')
                        ->required(),

                    Input::make('manager.email')
                        ->title('Email')
                        ->type('email')
                        ->placeholder('Enter email address')
                        ->required(),
                ]),

                Group::make([
                    Input::make('manager.phone')
                        ->title('Phone')
                        ->placeholder('Enter phone number'),

                    Input::make('manager.password')
                        ->title('Password')
                        ->type('password')
                        ->placeholder('Enter password for new manager')
                        ->help('Leave empty to keep current password')
                        ->canSee(!$this->manager->exists),
                ]),

                TextArea::make('manager.description')
                    ->title('Description')
                    ->placeholder('Enter manager description')
                    ->rows(3),

                Group::make([
                    Input::make('manager.base_commission')
                        ->title('Base Commission (%)')
                        ->type('number')
                        ->step(0.01)
                        ->placeholder('10.00')
                        ->required()
                        ->help('Default commission rate'),

                    Input::make('manager.tier2_threshold')
                        ->title('Tier 2 Threshold (AED)')
                        ->type('number')
                        ->step(0.01)
                        ->placeholder('40000.00')
                        ->required(),
                ]),

                Group::make([
                    Input::make('manager.tier2_commission')
                        ->title('Tier 2 Commission (%)')
                        ->type('number')
                        ->step(0.01)
                        ->placeholder('15.00')
                        ->required(),

                    Input::make('manager.tier3_threshold')
                        ->title('Tier 3 Threshold (AED)')
                        ->type('number')
                        ->step(0.01)
                        ->placeholder('120000.00')
                        ->required(),
                ]),

                Input::make('manager.tier3_commission')
                    ->title('Tier 3 Commission (%)')
                    ->type('number')
                    ->step(0.01)
                    ->placeholder('20.00')
                    ->required(),

                Group::make([
                    Input::make('manager.activity_threshold')
                        ->title('Activity Threshold (%)')
                        ->type('number')
                        ->step(0.01)
                        ->placeholder('70.00')
                        ->required()
                        ->help('Minimum % of active partners'),

                    Input::make('manager.activity_bonus')
                        ->title('Activity Bonus (%)')
                        ->type('number')
                        ->step(0.01)
                        ->placeholder('5.00')
                        ->required()
                        ->help('Additional % when threshold is met'),
                ]),

                CheckBox::make('manager.is_active')
                    ->title('Active')
                    ->placeholder('Is this manager active?')
                    ->value($this->manager->is_active ?? true)
                    ->sendTrueOrFalse(),
            ]),
        ];
    }

    /**
     * @param Manager $manager
     * @param Request $request
     */
    public function createOrUpdate(Manager $manager, Request $request)
    {
        try {
            $validationRules = [
                'manager.name' => 'required|string|max:255',
                'manager.email' => [
                    'required',
                    'email',
                    Rule::unique('managers', 'email')->ignore($manager->id)
                ],
                'manager.phone' => 'nullable|string|max:20',
                'manager.description' => 'nullable|string',
                'manager.password' => $manager->exists ? 'nullable|string|min:6' : 'required|string|min:6',
                'manager.base_commission' => 'required|numeric|min:0|max:100',
                'manager.tier2_threshold' => 'required|numeric|min:0',
                'manager.tier2_commission' => 'required|numeric|min:0|max:100',
                'manager.tier3_threshold' => 'required|numeric|min:0',
                'manager.tier3_commission' => 'required|numeric|min:0|max:100',
                'manager.activity_bonus' => 'required|numeric|min:0|max:100',
                'manager.activity_threshold' => 'required|numeric|min:0|max:100',
                'manager.is_active' => 'boolean',
            ];
            
            $request->validate($validationRules);

            $data = $request->get('manager');
            
            \DB::beginTransaction();
            
            try {
                // Если создаём нового менеджера - создаём пользователя
                if (!$manager->exists) {
                    // ✅ Приводим email к lowercase для консистентности с логином
                    $email = strtolower($data['email']);
                    
                    // Проверяем что такой email не занят
                    if (User::where('email', $email)->exists()) {
                        throw new \Exception('User with this email already exists');
                    }
                    
                    // Создаём пользователя с типом Manager (3)
                    $user = User::create([
                        'name' => $data['name'],
                        'email' => $email, // ✅ Используем lowercase email
                        'password' => \Hash::make($data['password']),
                        'type' => \App\Enums\Users\Type::Manager->value,
                        'partner_level' => \App\Enums\Partner\Level::Manager->value, // Level 1 - Manager
                        'phone' => $data['phone'] ?? null,
                        'email_verified_at' => now(), // Автоматически верифицируем
                        'status' => 1, // Active
                        'verification_status' => 1, // Verified
                    ]);
                    
                    $data['user_id'] = $user->id;
                    
                    // ✅ Также сохраняем lowercase email в таблице managers
                    $data['email'] = $email;
                    
                    // ✅ Создаём Partner профиль для менеджера
                    Partner::create([
                        'user_id' => $user->id,
                        'partner_id' => Partner::generatePartnerId(),
                        'name' => $data['name'],
                        'email' => $email,
                        'phone' => $data['phone'] ?? null,
                        'description' => $data['description'] ?? null,
                        'partner_level' => \App\Enums\Partner\Level::Manager->value, // Level 1 - Manager
                        'manager_id' => null, // Менеджер не подчиняется другому менеджеру
                        'reward_type' => Partner::REWARD_TYPE_PERCENTAGE,
                        'reward_value' => 10.00, // 10% для менеджера
                        'min_payout' => 100.00,
                        'is_active' => true,
                        'auto_approve' => true,
                        'balance_aed' => 0.00,
                        'total_earned_aed' => 0.00,
                        'total_withdrawn_aed' => 0.00,
                    ]);
                }
                
                // Удаляем password из данных менеджера (он не нужен в таблице managers)
                unset($data['password']);
                
                $manager->fill($data)->save();

                // Обновляем статистику
                $manager->updateStats();

                \DB::commit();

                Toast::info(__('Manager was saved.'));

                return redirect()->route('platform.managers');
                
            } catch (\Exception $e) {
                \DB::rollBack();
                throw $e;
            }
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            Toast::error('Validation failed: ' . implode(', ', $e->validator->errors()->all()));
            return back()->withInput();
        } catch (\Exception $e) {
            \Log::error('Error saving manager: ' . $e->getMessage());
            Toast::error('Error saving manager: ' . $e->getMessage());
            return back()->withInput();
        }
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
            return redirect()->route('platform.managers');
        }

        if ($manager->total_partners > 0) {
            Toast::error("Cannot delete manager. {$manager->total_partners} partners are assigned.");
            return back();
        }

        try {
            \DB::beginTransaction();
            
            // Получаем связанного User
            $user = $manager->user;
            
            if ($user) {
                // Удаляем Partner профиль менеджера
                Partner::where('user_id', $user->id)->delete();
                
                // Удаляем User
                $user->delete();
            }
            
            // Удаляем Manager
            $manager->delete();
            
            \DB::commit();
            
            Toast::info(__('Manager and related records were removed'));
        } catch (\Exception $e) {
            \DB::rollBack();
            Toast::error('Error deleting manager: ' . $e->getMessage());
        }

        return redirect()->route('platform.managers');
    }
}

