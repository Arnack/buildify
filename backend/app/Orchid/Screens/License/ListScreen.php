<?php

namespace App\Orchid\Screens\License;

use App\Models\User;
use App\Models\WorkDirection;
use App\Models\WorkType;
use App\Enums\Users\Type;
use App\Enums\Users\VerificationStatus;
use App\Events\LicenseStatusChangedEvent;
use Orchid\Screen\Screen;
use Orchid\Screen\TD;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Actions\DropDown;
use Orchid\Screen\Layouts\Table;
use Orchid\Support\Facades\Layout;
use Orchid\Support\Facades\Toast;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class ListScreen extends Screen
{
    /**
     * Fetch data to be displayed on the screen.
     *
     * @return array
     */
    public function query(): array
    {
        try {
            Log::info('License ListScreen: Loading licenses list');
            
            $licenses = User::where('type', Type::Executor->value)
                ->whereNotNull('license_file_path')
                ->with('works')
                ->orderByRaw("CASE 
                    WHEN verification_status = " . VerificationStatus::Pending->value . " THEN 1 
                    ELSE 2 
                END")
                ->orderBy('created_at', 'desc')
                ->paginate(15);

            Log::info('License ListScreen: Successfully loaded licenses', [
                'total_count' => $licenses->total(),
                'current_page' => $licenses->currentPage(),
            ]);

            return [
                'licenses' => $licenses
            ];
        } catch (\Exception $e) {
            Log::error('License ListScreen: Error loading licenses list', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error loading licenses list: ' . $e->getMessage());
            
            return [
                'licenses' => []
            ];
        }
    }

    /**
     * The name of the screen displayed in the header.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return 'Executor Licenses';
    }

    /**
     * The permissions required to access this screen.
     *
     * @return iterable|null
     */
    public function permission(): ?iterable
    {
        return [
            'platform.systems.licenses',
        ];
    }

    /**
     * The screen's action buttons.
     *
     * @return \Orchid\Screen\Action[]
     */
    public function commandBar(): array
    {
        return [];
    }

    /**
     * The screen's layout elements.
     *
     * @return \Orchid\Screen\Layout[]|string[]
     */
    public function layout(): array
    {
        return [
            Layout::table('licenses', [
                TD::make('name', 'Executor')
                    ->render(function (User $user) {
                        return Link::make($user->name)
                            ->route('platform.systems.licenses.view', $user->id);
                    }),

                TD::make('work_categories', 'Work Categories')
                    ->render(function (User $user) {
                        try {
                            if ($user->works->isEmpty()) {
                                return '<span class="text-muted">Not specified</span>';
                            }
                            
                            $categories = [];
                            $worksByDirection = $user->works->groupBy('direction');
                            
                            foreach ($worksByDirection as $direction => $works) {
                                try {
                                    $workDirection = WorkDirection::where('key', $direction)->first();
                                    $directionName = $workDirection 
                                        ? $workDirection->getLocalizedName('en') 
                                        : ucfirst(str_replace('_', ' ', $direction));
                                    
                                    $types = [];
                                    foreach ($works as $work) {
                                        try {
                                            $workType = WorkType::where('key', $work->type)->first();
                                            $typeName = $workType 
                                                ? $workType->getLocalizedName('en') 
                                                : ucfirst(str_replace('_', ' ', $work->type));
                                            $types[] = $typeName;
                                        } catch (\Exception $e) {
                                            Log::error('License ListScreen: Error getting work type', [
                                                'user_id' => $user->id,
                                                'work_type_key' => $work->type ?? 'unknown',
                                                'error' => $e->getMessage(),
                                            ]);
                                            $types[] = 'Unknown';
                                        }
                                    }
                                    
                                    if (!empty($types)) {
                                        $categories[] = $directionName . ': ' . implode(', ', array_slice($types, 0, 2)) . (count($types) > 2 ? ' +' . (count($types) - 2) . ' more' : '');
                                    }
                                } catch (\Exception $e) {
                                    Log::error('License ListScreen: Error getting work direction', [
                                        'user_id' => $user->id,
                                        'direction_key' => $direction ?? 'unknown',
                                        'error' => $e->getMessage(),
                                    ]);
                                }
                            }
                            
                            $totalCount = $user->works->count();
                            $displayCategories = implode('<br>', array_slice($categories, 0, 2));
                            if (count($categories) > 2) {
                                $displayCategories .= '<br><small class="text-muted">+' . (count($categories) - 2) . ' more categories</small>';
                            }
                            
                            return "<small>{$displayCategories}</small><br><span class='badge bg-info'>{$totalCount} types</span>";
                        } catch (\Exception $e) {
                            Log::error('License ListScreen: Error rendering work categories', [
                                'user_id' => $user->id,
                                'error' => $e->getMessage(),
                            ]);
                            return '<span class="text-danger">Error loading categories</span>';
                        }
                    }),

                TD::make('license_file', 'License File')
                    ->render(function (User $user) {
                        try {
                            if (!$user->license_file_path) {
                                return '<span class="text-muted">No file</span>';
                            }
                            
                            $fileName = basename($user->license_file_path);
                            $extension = pathinfo($fileName, PATHINFO_EXTENSION);
                            
                            // Check if file exists
                            $fileExists = Storage::disk('local')->exists($user->license_file_path);
                            $statusBadge = $fileExists 
                                ? '' 
                                : ' <span class="badge bg-danger" title="File not found in storage">⚠️</span>';
                            
                            return "<span class='badge bg-light text-dark'>.{$extension}</span> " . $fileName . $statusBadge;
                        } catch (\Exception $e) {
                            Log::error('License ListScreen: Error rendering license file', [
                                'user_id' => $user->id,
                                'error' => $e->getMessage(),
                            ]);
                            return '<span class="text-danger">Error</span>';
                        }
                    }),

                TD::make('verification_status', 'Status')
                    ->render(function (User $user) {
                        $badgeClass = match($user->verification_status) {
                            VerificationStatus::Pending->value => 'bg-warning text-dark',
                            VerificationStatus::Approved->value => 'bg-success text-white',
                            VerificationStatus::Rejected->value => 'bg-danger text-white',
                            default => 'bg-secondary text-white'
                        };
                        
                        $statusText = match($user->verification_status) {
                            VerificationStatus::Pending->value => 'Pending Review',
                            VerificationStatus::Approved->value => 'Approved',
                            VerificationStatus::Rejected->value => 'Rejected',
                            default => 'Not Required'
                        };
                        
                        return "<span class='badge {$badgeClass}' style='font-size: 12px; padding: 4px 8px;'>{$statusText}</span>";
                    }),

                TD::make('updated_at', 'Uploaded')
                    ->render(function (User $user) {
                        if ($user->updated_at instanceof \Carbon\Carbon) {
                            return $user->updated_at->format('d.m.Y H:i');
                        }
                        return $user->updated_at ? date('d.m.Y H:i', strtotime($user->updated_at)) : '-';
                    }),

                TD::make('verified_at', 'Verified')
                    ->render(function (User $user) {
                        if (!$user->verified_at) {
                            return '-';
                        }
                        if ($user->verified_at instanceof \Carbon\Carbon) {
                            return $user->verified_at->format('d.m.Y H:i');
                        }
                        return date('d.m.Y H:i', strtotime($user->verified_at));
                    }),

                TD::make('actions', 'Actions')
                    ->render(function (User $user) {
                        return DropDown::make()
                            ->icon('bs.three-dots-vertical')
                            ->list([
                                Link::make('View')
                                    ->icon('bs.eye')
                                    ->route('platform.systems.licenses.view', $user->id),
                                
                                Link::make('Download License')
                                    ->icon('bs.download')
                                    ->href(route('admin.download-executor-license', $user->id))
                                    ->target('_blank'),

                                Button::make('Approve')
                                    ->icon('bs.check-circle')
                                    ->confirm('Approve this executor\'s license?')
                                    ->method('approve', ['user' => $user->id])
                                    ->canSee($user->verification_status === VerificationStatus::Pending->value),

                                Button::make('Reject')
                                    ->icon('bs.x-circle')
                                    ->confirm('Reject this executor\'s license?')
                                    ->method('reject', ['user' => $user->id])
                                    ->canSee($user->verification_status === VerificationStatus::Pending->value),

                                Button::make('Delete License')
                                    ->icon('bs.trash')
                                    ->confirm('Delete this license file? This will reset verification status to NotUploaded.')
                                    ->method('deleteLicense', ['user' => $user->id])
                                    ->canSee($user->license_file_path !== null),

                                Button::make('Reset Verification')
                                    ->icon('bs.arrow-counterclockwise')
                                    ->confirm('Reset verification to Pending for re-review?')
                                    ->method('resetVerification', ['user' => $user->id])
                                    ->canSee(
                                        $user->verification_status === VerificationStatus::Approved->value ||
                                        $user->verification_status === VerificationStatus::Rejected->value
                                    ),
                            ]);
                    }),
            ])
        ];
    }

    /**
     * Approve executor license
     */
    public function approve(Request $request)
    {
        try {
            $userId = $request->get('user');
            
            Log::info('License ListScreen: Approving executor license', [
                'user_id' => $userId,
            ]);
            
            $user = User::findOrFail($userId);
            
            // Verify user is an executor
            if ($user->type !== Type::Executor->value) {
                Log::warning('License ListScreen: Attempted to approve non-executor user', [
                    'user_id' => $user->id,
                    'user_type' => $user->type,
                ]);
                Toast::error('Error: User is not an executor');
                return redirect()->route('platform.systems.licenses');
            }
            
            $user->update([
                'verification_status' => VerificationStatus::Approved->value,
                'verification_comment' => 'License approved by administrator',
                'verified_at' => now(),
            ]);

            // Принудительно вызываем Observer для отправки WebSocket уведомлений
            $user->refresh();
            
            // 🔄 Real-time: Отправляем событие об изменении статуса лицензии
            event(new \App\Events\LicenseStatusChangedEvent([
                'user_id' => $user->id,
                'verification_status' => VerificationStatus::Approved->value,
                'work_direction' => null, // Work direction already set
                'license_url' => $user->license_file_path,
                'verification_comment' => 'License approved by administrator',
            ]));
            
            Log::info('📡 WebSocket: License approved from admin panel', [
                'user_id' => $user->id,
                'status' => 'approved',
            ]);
            
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'Лицензия одобрена',
                'Ваша лицензия была одобрена администратором. Теперь вы можете откликаться на заказы.',
                [
                    'user_id' => $user->id,
                    'verification_status' => $user->verification_status,
                    'verification_comment' => $user->verification_comment,
                    'verified_at' => $user->verified_at?->toISOString(),
                    'old_status' => VerificationStatus::Pending->value,
                ],
                $user->id
            ));

            Log::info('License ListScreen: Successfully approved executor license', [
                'user_id' => $user->id,
            ]);

            Toast::success('Executor license approved');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ListScreen: Error approving executor license', [
                'user_id' => $request->get('user'),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error approving license: ' . $e->getMessage());
            return redirect()->route('platform.systems.licenses');
        }
    }

    /**
     * Reject executor license
     */
    public function reject(Request $request)
    {
        try {
            $userId = $request->get('user');
            
            Log::info('License ListScreen: Rejecting executor license', [
                'user_id' => $userId,
            ]);
            
            $user = User::findOrFail($userId);
            
            // Verify user is an executor
            if ($user->type !== Type::Executor->value) {
                Log::warning('License ListScreen: Attempted to reject non-executor user', [
                    'user_id' => $user->id,
                    'user_type' => $user->type,
                ]);
                Toast::error('Error: User is not an executor');
                return redirect()->route('platform.systems.licenses');
            }
            
            $user->update([
                'verification_status' => VerificationStatus::Rejected->value,
                'verification_comment' => 'License rejected by administrator',
                'verified_at' => now(),
            ]);

            // Принудительно вызываем Observer для отправки WebSocket уведомлений
            $user->refresh();
            
            // 🔄 Real-time: Отправляем событие об изменении статуса лицензии
            event(new \App\Events\LicenseStatusChangedEvent([
                'user_id' => $user->id,
                'verification_status' => VerificationStatus::Rejected->value,
                'work_direction' => null,
                'license_url' => null, // Rejected - no valid license
                'verification_comment' => 'License rejected by administrator',
            ]));
            
            Log::info('📡 WebSocket: License rejected from admin panel', [
                'user_id' => $user->id,
                'status' => 'rejected',
            ]);
            
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'Лицензия отклонена',
                'Ваша лицензия была отклонена администратором. Пожалуйста, загрузите новую лицензию.',
                [
                    'user_id' => $user->id,
                    'verification_status' => $user->verification_status,
                    'verification_comment' => $user->verification_comment,
                    'verified_at' => $user->verified_at?->toISOString(),
                    'old_status' => VerificationStatus::Pending->value,
                ],
                $user->id
            ));

            Log::info('License ListScreen: Successfully rejected executor license', [
                'user_id' => $user->id,
            ]);

            Toast::warning('Executor license rejected');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ListScreen: Error rejecting executor license', [
                'user_id' => $request->get('user'),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error rejecting license: ' . $e->getMessage());
            return redirect()->route('platform.systems.licenses');
        }
    }

    /**
     * Reset executor license verification
     */
    public function resetVerification(Request $request)
    {
        try {
            $userId = $request->get('user');
            
            Log::info('License ListScreen: Resetting executor license verification', [
                'user_id' => $userId,
            ]);
            
            $user = User::findOrFail($userId);
            
            // Verify user is an executor
            if ($user->type !== Type::Executor->value) {
                Log::warning('License ListScreen: Attempted to reset non-executor user', [
                    'user_id' => $user->id,
                    'user_type' => $user->type,
                ]);
                Toast::error('Error: User is not an executor');
                return redirect()->route('platform.systems.licenses');
            }

            // Check if verification can be reset
            if ($user->verification_status === VerificationStatus::Pending->value) {
                Log::warning('License ListScreen: Attempted to reset already pending license', [
                    'user_id' => $user->id,
                ]);
                Toast::warning('License is already in Pending status');
                return redirect()->route('platform.systems.licenses');
            }

            $previousStatus = $user->verification_status;
            
            $user->update([
                'verification_status' => VerificationStatus::Pending->value,
                'verification_comment' => 'Verification reset by administrator for re-review',
                'verified_at' => null,
            ]);

            // Отправляем уведомление пользователю
            $user->refresh();
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'Verification Reset',
                'Your license verification has been reset and will be reviewed again by the administrator.',
                [
                    'user_id' => $user->id,
                    'verification_status' => $user->verification_status,
                    'verification_comment' => $user->verification_comment,
                    'verified_at' => null,
                    'old_status' => $previousStatus,
                ],
                $user->id
            ));

            Log::info('License ListScreen: Successfully reset executor license verification', [
                'user_id' => $user->id,
                'previous_status' => $previousStatus,
            ]);

            Toast::info('License verification has been reset to Pending status');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ListScreen: Error resetting executor license verification', [
                'user_id' => $request->get('user'),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error resetting license verification: ' . $e->getMessage());
            return redirect()->route('platform.systems.licenses');
        }
    }

    /**
     * Delete license file
     */
    public function deleteLicense(Request $request)
    {
        try {
            $userId = $request->get('user');
            
            Log::info('License ListScreen: Deleting executor license file', [
                'user_id' => $userId,
            ]);
            
            $user = User::findOrFail($userId);
            
            // Verify user is an executor
            if ($user->type !== Type::Executor->value) {
                Log::warning('License ListScreen: Attempted to delete license of non-executor user', [
                    'user_id' => $user->id,
                    'user_type' => $user->type,
                ]);
                Toast::error('Error: User is not an executor');
                return redirect()->route('platform.systems.licenses');
            }

            // Delete license file from storage
            if ($user->license_file_path && Storage::disk('local')->exists($user->license_file_path)) {
                Storage::disk('local')->delete($user->license_file_path);
                Log::info('License file deleted from storage', [
                    'file_path' => $user->license_file_path,
                ]);
            }

            $previousStatus = $user->verification_status;
            
            // Reset verification status to NotUploaded
            $user->update([
                'license_file_path' => null,
                'verification_status' => VerificationStatus::NotUploaded->value,
                'verification_comment' => 'License deleted by administrator',
                'verified_at' => null,
            ]);

            // Send notification to user
            $user->refresh();
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'License Deleted',
                'Your license has been deleted by the administrator. Please upload a new license file.',
                [
                    'user_id' => $user->id,
                    'verification_status' => $user->verification_status,
                    'verification_comment' => $user->verification_comment,
                    'verified_at' => null,
                    'old_status' => $previousStatus,
                ],
                $user->id
            ));

            Log::info('License ListScreen: Successfully deleted executor license', [
                'user_id' => $user->id,
                'previous_status' => $previousStatus,
            ]);

            Toast::info('License file has been deleted successfully');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ListScreen: Error deleting executor license', [
                'user_id' => $request->get('user'),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error deleting license: ' . $e->getMessage());
            return redirect()->route('platform.systems.licenses');
        }
    }
}
