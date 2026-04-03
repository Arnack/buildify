<?php

namespace App\Orchid\Screens\License;

use App\Models\User;
use App\Models\WorkDirection;
use App\Models\WorkType;
use App\Enums\Users\Type;
use App\Enums\Users\VerificationStatus;
use App\Events\LicenseStatusChangedEvent;
use Orchid\Screen\Screen;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Fields\Input;
use Orchid\Screen\Fields\TextArea;
use Orchid\Screen\Fields\Group;
use Orchid\Support\Facades\Layout;
use Orchid\Support\Facades\Toast;
use Orchid\Support\Color;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class ViewScreen extends Screen
{
    /**
     * @var User
     */
    public $user;

    /**
     * Fetch data to be displayed on the screen.
     *
     * @return array
     */
    public function query(User $user): array
    {
        try {
            Log::info('License ViewScreen: Loading license view', [
                'user_id' => $user->id,
                'user_type' => $user->type,
                'has_license' => !empty($user->license_file_path),
            ]);

            // Check that this is an executor with a license
            if ($user->type !== Type::Executor->value) {
                Log::warning('License ViewScreen: User is not an executor', [
                    'user_id' => $user->id,
                    'user_type' => $user->type,
                ]);
                abort(404, 'License not found: User is not an executor');
            }

            if (!$user->license_file_path) {
                Log::warning('License ViewScreen: License file path is empty', [
                    'user_id' => $user->id,
                ]);
                abort(404, 'License not found: No license file uploaded');
            }

            // Check if file exists in storage
            if (!Storage::disk('local')->exists($user->license_file_path)) {
                Log::error('License ViewScreen: License file does not exist in storage', [
                    'user_id' => $user->id,
                    'file_path' => $user->license_file_path,
                ]);
                Toast::error('License file not found in storage. Please contact support.');
            }

            $this->user = $user->load('works');

            Log::info('License ViewScreen: Successfully loaded license view', [
                'user_id' => $user->id,
                'works_count' => $user->works->count(),
            ]);

            return [
                'user' => $user,
                'verification' => [
                    'status' => $user->verification_status,
                    'comment' => $user->verification_comment,
                ],
                'work_categories' => $this->getWorkCategoriesText($user),
            ];
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error loading license view', [
                'user_id' => $user->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            throw $e;
        }
    }

    /**
     * The name of the screen displayed in the header.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return 'Executor License: ' . $this->user->name;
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
        return [
            Link::make('Back to List')
                ->icon('bs.arrow-left')
                ->route('platform.systems.licenses'),

            Link::make('Download License')
                ->icon('bs.download')
                ->href(route('admin.download-executor-license', $this->user->id)),

            Button::make('Approve')
                ->icon('bs.check-circle')
                ->confirm('Approve this executor\'s license?')
                ->method('approve')
                ->type(Color::SUCCESS)
                ->canSee($this->user->verification_status === VerificationStatus::Pending->value),

            Button::make('Reject')
                ->icon('bs.x-circle')
                ->confirm('Reject this executor\'s license?')
                ->method('reject')
                ->type(Color::DANGER)
                ->canSee($this->user->verification_status === VerificationStatus::Pending->value),

            Button::make('Delete License')
                ->icon('bs.trash')
                ->confirm('Delete this license file? This will reset verification status to NotUploaded.')
                ->method('deleteLicense')
                ->type(Color::DANGER)
                ->canSee($this->user->license_file_path !== null),

            Button::make('Reset Verification')
                ->icon('bs.arrow-counterclockwise')
                ->confirm('Reset verification status to Pending? This will allow re-review of the license.')
                ->method('resetVerification')
                ->type(Color::WARNING)
                ->canSee(
                    $this->user->verification_status === VerificationStatus::Approved->value ||
                    $this->user->verification_status === VerificationStatus::Rejected->value
                ),
        ];
    }

    /**
     * The screen's layout elements.
     *
     * @return \Orchid\Screen\Layout[]|string[]
     */
    public function layout(): array
    {
        try {
            if (!$this->user) {
                Log::error('License ViewScreen: User not initialized in layout method');
                return [
                    Layout::rows([
                        Input::make('error')
                            ->title('Error')
                            ->value('User not loaded. Please go back to the license list.')
                            ->readonly(),
                    ]),
                ];
            }

            return [
                Layout::rows([
                Group::make([
                    Input::make('user.name')
                        ->title('Executor Name')
                        ->readonly(),

                    Input::make('user.email')
                        ->title('Email')
                        ->readonly(),
                ]),

                Group::make([
                    Input::make('user.phone')
                        ->title('Phone')
                        ->readonly(),

                    Input::make('status_display')
                        ->title('Current Status')
                        ->value($this->getStatusText())
                        ->readonly(),
                ]),

                Group::make([
                    Input::make('license_uploaded')
                        ->title('License Upload Date')
                        ->value($this->user && $this->user->created_at 
                            ? ($this->user->created_at instanceof \Carbon\Carbon 
                                ? $this->user->created_at->format('d.m.Y H:i') 
                                : date('d.m.Y H:i', strtotime($this->user->created_at))) 
                            : 'Not available')
                        ->readonly(),

                    Input::make('user.verified_at')
                        ->title('Verification Date')
                        ->value($this->user && $this->user->verified_at 
                            ? ($this->user->verified_at instanceof \Carbon\Carbon 
                                ? $this->user->verified_at->format('d.m.Y H:i') 
                                : date('d.m.Y H:i', strtotime($this->user->verified_at)))
                            : 'Not verified')
                        ->readonly(),
                ]),

                Group::make([
                    Input::make('license_file')
                        ->title('License File')
                        ->value($this->user->license_file_path ? basename($this->user->license_file_path) : 'No file uploaded')
                        ->readonly(),

                    Input::make('file_size')
                        ->title('File Size')
                        ->value($this->getFileSize())
                        ->readonly(),
                ]),

                TextArea::make('work_categories')
                    ->title('Work Categories')
                    ->value($this->user ? $this->getWorkCategoriesText($this->user) : 'User not loaded')
                    ->readonly()
                    ->rows(6)
                    ->help('Categories and types of work that the executor can perform'),

                TextArea::make('verification.comment')
                    ->title('Verification Comment')
                    ->placeholder('Enter comment (optional)')
                    ->rows(3)
                    ->help('Comment will be saved when approving or rejecting'),

                ...($this->user && $this->user->verification_comment ? [
                    TextArea::make('previous_comment')
                        ->title('Previous Comment')
                        ->value($this->user->verification_comment)
                        ->readonly()
                        ->rows(2)
                ] : []),
            ])->title('Executor Information')
            ];
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error in layout method', [
                'user_id' => $this->user->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            
            return [
                Layout::rows([
                    Input::make('error')
                        ->title('Error')
                        ->value('Error loading layout: ' . $e->getMessage())
                        ->readonly(),
                ]),
            ];
        }
    }

    /**
     * Get text representation of status
     */
    private function getStatusText(): string
    {
        if (!$this->user) {
            return '❓ User not loaded';
        }
        
        return match($this->user->verification_status) {
            VerificationStatus::Pending->value => '⏳ Pending Review',
            VerificationStatus::Approved->value => '✅ Approved',
            VerificationStatus::Rejected->value => '❌ Rejected',
            default => '❓ Not Required'
        };
    }

    /**
     * Get license file size
     */
    private function getFileSize(): string
    {
        try {
            if (!$this->user) {
                return 'User not loaded';
            }
            
            if (!$this->user->license_file_path) {
                Log::warning('License ViewScreen: No license file path', [
                    'user_id' => $this->user->id,
                ]);
                return 'File path not set';
            }

            if (!Storage::disk('local')->exists($this->user->license_file_path)) {
                Log::warning('License ViewScreen: License file does not exist', [
                    'user_id' => $this->user->id,
                    'file_path' => $this->user->license_file_path,
                ]);
                return 'File not found';
            }

            $sizeBytes = Storage::disk('local')->size($this->user->license_file_path);
            
            if ($sizeBytes === false || $sizeBytes === null) {
                Log::error('License ViewScreen: Unable to get file size', [
                    'user_id' => $this->user->id,
                    'file_path' => $this->user->license_file_path,
                ]);
                return 'Unable to determine size';
            }
            
            if ($sizeBytes < 1024) {
                return $sizeBytes . ' B';
            } elseif ($sizeBytes < 1024 * 1024) {
                return round($sizeBytes / 1024, 2) . ' KB';
            } else {
                return round($sizeBytes / (1024 * 1024), 2) . ' MB';
            }
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error getting file size', [
                'user_id' => $this->user->id ?? null,
                'error' => $e->getMessage(),
            ]);
            return 'Error getting file size';
        }
    }

    /**
     * Get formatted text of work categories
     */
    private function getWorkCategoriesText(User $user): string
    {
        try {
            if ($user->works->isEmpty()) {
                return 'No work categories specified';
            }

            $categories = [];
            
            // Group works by direction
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
                            Log::error('License ViewScreen: Error getting work type name', [
                                'user_id' => $user->id,
                                'work_type_key' => $work->type ?? 'unknown',
                                'error' => $e->getMessage(),
                            ]);
                            $types[] = 'Unknown type';
                        }
                    }
                    
                    if (!empty($types)) {
                        $categories[] = $directionName . ': ' . implode(', ', $types);
                    }
                } catch (\Exception $e) {
                    Log::error('License ViewScreen: Error getting work direction name', [
                        'user_id' => $user->id,
                        'work_direction_key' => $direction ?? 'unknown',
                        'error' => $e->getMessage(),
                    ]);
                    $categories[] = 'Unknown direction: ' . count($works) . ' types';
                }
            }
            
            return implode("\n", $categories);
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error getting work categories text', [
                'user_id' => $user->id ?? null,
                'error' => $e->getMessage(),
            ]);
            return 'Error loading work categories';
        }
    }

    /**
     * Approve executor license
     */
    public function approve(Request $request)
    {
        try {
            if (!$this->user) {
                Log::error('License ViewScreen: User not initialized in approve method');
                Toast::error('Error: User data not loaded');
                return redirect()->route('platform.systems.licenses');
            }

            $comment = $request->get('verification.comment', 'License approved by administrator');
            
            Log::info('License ViewScreen: Approving executor license', [
                'user_id' => $this->user->id,
                'admin_comment' => $comment,
            ]);
            
            $this->user->update([
                'verification_status' => VerificationStatus::Approved->value,
                'verification_comment' => $comment,
                'verified_at' => now(),
            ]);

            // Принудительно вызываем Observer для отправки WebSocket уведомлений
            $this->user->refresh();
            
            // 🔄 Real-time: Отправляем событие об изменении статуса лицензии
            Log::info('🎯 [ViewScreen] Dispatching LicenseStatusChangedEvent', [
                'user_id' => $this->user->id,
                'status' => VerificationStatus::Approved->value,
                'license_file_path' => $this->user->license_file_path,
            ]);
            
            event(new \App\Events\LicenseStatusChangedEvent([
                'user_id' => $this->user->id,
                'verification_status' => VerificationStatus::Approved->value,
                'work_direction' => null,
                'license_url' => $this->user->license_file_path,
                'verification_comment' => $comment,
            ]));
            
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'License Approved',
                'Your license has been approved by the administrator. You can now respond to orders.',
                [
                    'user_id' => $this->user->id,
                    'verification_status' => $this->user->verification_status,
                    'verification_comment' => $this->user->verification_comment,
                    'verified_at' => $this->user->verified_at?->toISOString(),
                    'old_status' => VerificationStatus::Pending->value,
                ],
                $this->user->id
            ));

            Log::info('License ViewScreen: Successfully approved executor license', [
                'user_id' => $this->user->id,
            ]);

            Toast::success('Executor license approved');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error approving executor license', [
                'user_id' => $this->user->id ?? null,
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
            if (!$this->user) {
                Log::error('License ViewScreen: User not initialized in reject method');
                Toast::error('Error: User data not loaded');
                return redirect()->route('platform.systems.licenses');
            }

            $comment = $request->get('verification.comment', 'License rejected by administrator');
            
            Log::info('License ViewScreen: Rejecting executor license', [
                'user_id' => $this->user->id,
                'admin_comment' => $comment,
            ]);
            
            $this->user->update([
                'verification_status' => VerificationStatus::Rejected->value,
                'verification_comment' => $comment,
                'verified_at' => now(),
            ]);

            // Принудительно вызываем Observer для отправки WebSocket уведомлений
            $this->user->refresh();
            
            // 🔄 Real-time: Отправляем событие об изменении статуса лицензии
            event(new \App\Events\LicenseStatusChangedEvent([
                'user_id' => $this->user->id,
                'verification_status' => VerificationStatus::Rejected->value,
                'work_direction' => null,
                'license_url' => null,
                'verification_comment' => $comment,
            ]));
            
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'License Rejected',
                'Your license has been rejected by the administrator. Please upload a new license.',
                [
                    'user_id' => $this->user->id,
                    'verification_status' => $this->user->verification_status,
                    'verification_comment' => $this->user->verification_comment,
                    'verified_at' => $this->user->verified_at?->toISOString(),
                    'old_status' => VerificationStatus::Pending->value,
                ],
                $this->user->id
            ));

            Log::info('License ViewScreen: Successfully rejected executor license', [
                'user_id' => $this->user->id,
            ]);

            Toast::warning('Executor license rejected');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error rejecting executor license', [
                'user_id' => $this->user->id ?? null,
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
            if (!$this->user) {
                Log::error('License ViewScreen: User not initialized in resetVerification method');
                Toast::error('Error: User data not loaded');
                return redirect()->route('platform.systems.licenses');
            }

            $previousStatus = $this->user->verification_status;
            
            Log::info('License ViewScreen: Resetting executor license verification', [
                'user_id' => $this->user->id,
                'previous_status' => $previousStatus,
            ]);
            
            $this->user->update([
                'verification_status' => VerificationStatus::Pending->value,
                'verification_comment' => 'Verification reset by administrator for re-review',
                'verified_at' => null,
            ]);

            // Отправляем уведомление пользователю
            $this->user->refresh();
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'Verification Reset',
                'Your license verification has been reset and will be reviewed again by the administrator.',
                [
                    'user_id' => $this->user->id,
                    'verification_status' => $this->user->verification_status,
                    'verification_comment' => $this->user->verification_comment,
                    'verified_at' => null,
                    'old_status' => $previousStatus,
                ],
                $this->user->id
            ));

            Log::info('License ViewScreen: Successfully reset executor license verification', [
                'user_id' => $this->user->id,
                'previous_status' => $previousStatus,
            ]);

            Toast::info('License verification has been reset to Pending status');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error resetting executor license verification', [
                'user_id' => $this->user->id ?? null,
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
            if (!$this->user) {
                Log::error('License ViewScreen: User not initialized in deleteLicense method');
                Toast::error('Error: User data not loaded');
                return redirect()->route('platform.systems.licenses');
            }

            Log::info('License ViewScreen: Deleting executor license file', [
                'user_id' => $this->user->id,
                'license_file_path' => $this->user->license_file_path,
            ]);

            // Удаляем файл лицензии из storage
            if ($this->user->license_file_path && Storage::disk('local')->exists($this->user->license_file_path)) {
                Storage::disk('local')->delete($this->user->license_file_path);
                Log::info('License file deleted from storage', [
                    'file_path' => $this->user->license_file_path,
                ]);
            }

            $previousStatus = $this->user->verification_status;

            // Сбрасываем статус верификации на NotUploaded
            $this->user->update([
                'license_file_path' => null,
                'verification_status' => VerificationStatus::NotUploaded->value,
                'verification_comment' => 'License deleted by administrator',
                'verified_at' => null,
            ]);

            // Отправляем уведомление пользователю
            $this->user->refresh();
            event(new \App\Events\UserNotificationEvent(
                'verification_status_changed',
                'License Deleted',
                'Your license has been deleted by the administrator. Please upload a new license file.',
                [
                    'user_id' => $this->user->id,
                    'verification_status' => $this->user->verification_status,
                    'verification_comment' => $this->user->verification_comment,
                    'verified_at' => null,
                    'old_status' => $previousStatus,
                ],
                $this->user->id
            ));

            Log::info('License ViewScreen: Successfully deleted executor license', [
                'user_id' => $this->user->id,
                'previous_status' => $previousStatus,
            ]);

            Toast::info('License file has been deleted successfully');
            
            return redirect()->route('platform.systems.licenses');
        } catch (\Exception $e) {
            Log::error('License ViewScreen: Error deleting executor license', [
                'user_id' => $this->user->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error('Error deleting license: ' . $e->getMessage());
            return redirect()->route('platform.systems.licenses');
        }
    }
}
