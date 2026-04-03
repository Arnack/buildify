<?php

namespace App\Orchid\Screens\Executor;

use App\Enums\Users\Status;
use App\Enums\Users\Type;
use App\Models\User;
use App\Models\UserWork;
use App\Orchid\Layouts\Executor\EditLayout;
use App\Orchid\Layouts\Executor\WorkLayout;
use App\Rules\PhoneNumberCheck;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Layout;
use Orchid\Screen\Screen;
use Orchid\Support\Facades\Toast;

class CreateScreen extends Screen
{
    public function query(): iterable
    {
        try {
            Log::info('Executor CreateScreen: Loading create form');
            return ['executor' => null];
        } catch (\Exception $e) {
            Log::error('Executor CreateScreen: Error loading create form', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error loading create form: ' . $e->getMessage());
            return ['executor' => null];
        }
    }

    /**
     * Display header name.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return __('Create executor');
    }

    public function commandBar(): iterable
    {
        return [
            Button::make(__('Save'))
                ->icon('check')
                ->method('save'),
            Link::make(__('Reset changes'))
                ->icon('reload')
                ->route('platform.systems.executors.create'),
        ];
    }

    /**
     * Views.
     *
     * @return Layout[]|string[]
     */
    public function layout(): iterable
    {
        return [
            EditLayout::class,
            WorkLayout::class,
        ];
    }

    public function save(Request $request): RedirectResponse
    {
        try {
            Log::info('Executor CreateScreen: Starting executor creation');
            
            $executor = DB::transaction(function () use ($request) {
                $data = $request->validate([
                    'executor.name' => ['required', 'string',],
                    'executor.about_me' => ['nullable', 'string',],
                    'executor.email' => [
                        'required',
                        Rule::unique('users', 'email')->where(function ($query) {
                            return $query->where('status', '!=', Status::Deleted->value);
                        })
                    ],
                    'executor.phone' => [
                        'required',
                        Rule::unique('users', 'phone')->where(function ($query) {
                            return $query->where('status', '!=', Status::Deleted->value);
                        }),
                        new PhoneNumberCheck,
                    ],
                    'executor.telegram' => ['nullable', 'string',],
                    'executor.whatsApp' => ['nullable', 'string',],
                    'executor.facebook' => ['nullable', 'string',],
                    'executor.viber' => ['nullable', 'string',],

                    'password' => ['required', 'string',],
                ])['executor'];

                Log::info('Executor CreateScreen: Validation passed', [
                    'email' => $data['email'],
                    'phone' => $data['phone'],
                ]);

                // ✅ Приводим email к lowercase для консистентности с логином
                $data['email'] = strtolower($data['email']);
                
                $data['password'] = Hash::make($request->password);
                $data['type'] = Type::Executor->value;

                $executor = User::create($data);

                Log::info('Executor CreateScreen: User created', [
                    'user_id' => $executor->id,
                ]);

                $worksCount = 0;
                $works = $request->get('works', []);
                
                Log::info('Executor CreateScreen: Starting works assignment', [
                    'user_id' => $executor->id,
                    'total_directions' => count($works),
                ]);

                foreach ($works as $direction => $types) {
                    Log::info('Executor CreateScreen: Processing direction', [
                        'direction' => $direction,
                        'types_count' => count($types),
                    ]);

                    foreach ($types as $type => $value) {
                        if ($value === '1' || $value === 1 || $value === true) {
                            Log::info('Executor CreateScreen: Creating work', [
                                'direction' => $direction,
                                'type' => $type,
                            ]);

                            $startTime = microtime(true);
                            UserWork::firstOrCreate([
                                'user_id' => $executor->id,
                                'direction' => $direction,
                                'type' => $type,
                            ]);
                            $duration = round((microtime(true) - $startTime) * 1000, 2);

                            Log::info('Executor CreateScreen: Work created', [
                                'direction' => $direction,
                                'type' => $type,
                                'duration_ms' => $duration,
                            ]);

                            $worksCount++;
                        }
                    }
                }

                Log::info('Executor CreateScreen: Works assigned', [
                    'user_id' => $executor->id,
                    'works_count' => $worksCount,
                ]);

                return $executor->refresh();
            });

            Log::info('Executor CreateScreen: Successfully created executor', [
                'executor_id' => $executor->id,
            ]);

            Toast::info(__('Executor created'));

            return redirect()->route('platform.systems.executors.edit', ['executor' => $executor->id,]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::warning('Executor CreateScreen: Validation error', [
                'errors' => $e->errors(),
            ]);
            // Убираем works из old input чтобы избежать htmlspecialchars error
            return redirect()->back()
                ->withErrors($e->errors())
                ->withInput($request->except('works'));
        } catch (\Exception $e) {
            Log::error('Executor CreateScreen: Error creating executor', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error creating executor: ' . $e->getMessage());
            return redirect()->route('platform.systems.executors.create');
        }
    }
}
