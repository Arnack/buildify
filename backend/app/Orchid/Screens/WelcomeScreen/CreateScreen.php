<?php

namespace App\Orchid\Screens\WelcomeScreen;

use App\Models\WelcomeScreenSetting;
use App\Orchid\Layouts\WelcomeScreen\EditWithCarouselLayout;
use Orchid\Attachment\Models\Attachment;
use App\Services\FileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Layout;
use Orchid\Screen\Screen;
use Orchid\Support\Facades\Toast;

class CreateScreen extends Screen
{
    public function __construct(private readonly FileService $fileService)
    {
    }

    public function query(): iterable
    {
        return ['setting' => null];
    }

    /**
     * Display header name.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return __('Create Welcome Screen Setting');
    }

    public function description(): ?string
    {
        return __('Configure title, description and media for welcome screen');
    }

    public function commandBar(): iterable
    {
        return [
            Button::make(__('Save'))
                ->icon('check')
                ->method('save'),
            Link::make(__('Cancel'))
                ->icon('close')
                ->route('platform.systems.welcome-screen'),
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
            EditWithCarouselLayout::class,
        ];
    }

    public function save(Request $request): RedirectResponse
    {
        try {
            $setting = DB::transaction(function () use ($request) {
                $validated = $request->validate([
                    'media_id' => 'nullable|integer',
                    'carousel_images' => 'nullable|array',
                    'carousel_images.*' => 'integer|exists:attachments,id',
                    'setting.title' => 'nullable|string|max:255',
                    'setting.description' => 'nullable|string',
                    'setting.media_type' => 'required|string|in:image,video',
                    'setting.language' => 'required|string|max:10',
                    'setting.is_active' => 'nullable|boolean',
                ]);

                $data = $validated['setting'] ?? [];
                
                // Устанавливаем значение по умолчанию для is_active если не передано
                if (!isset($data['is_active'])) {
                    $data['is_active'] = true;
                }

                // Добавляем media_id из attachment, если он был загружен
                if ($request->get('media_id') !== null && $request->get('media_id') != 0) {
                    $data['media_id'] = $request->get('media_id');
                }

                // Собираем карусель, если загружены изображения
                $carouselImages = (array) ($request->get('carousel_images', []));
                if (count($carouselImages) > 0) {
                    $carouselData = [];
                    foreach ($carouselImages as $index => $attachmentId) {
                        $attachment = Attachment::find($attachmentId);
                        if ($attachment) {
                            $imageUrl = $attachment->url();
                            if (!str_starts_with($imageUrl, 'http')) {
                                $baseUrl = config('app.url');
                                $imageUrl = $baseUrl . $imageUrl;
                            }
                            $imageUrl = str_replace(['localhost:3000', 'localhost'], ['10.0.2.2:3000', '10.0.2.2'], $imageUrl);
                            $carouselData[] = [
                                'id' => $attachmentId,
                                'image_url' => $imageUrl,
                                'title' => $data['title'] ?? 'Welcome to Buildlify',
                                'description' => $data['description'] ?? 'Find the best performers',
                                'order' => $index,
                            ];
                        }
                    }
                    $data['carousel'] = $carouselData;
                } else {
                    $data['carousel'] = null;
                }

                $setting = WelcomeScreenSetting::create($data);

                return $setting->refresh();
            });

            Toast::success(__('Welcome screen setting created successfully'));

            return redirect()->route('platform.systems.welcome-screen');
        } catch (\Illuminate\Validation\ValidationException $e) {
            Toast::error(__('Validation failed. Please check all required fields.'));
            return back()->withErrors($e->errors())->withInput();
        } catch (\Exception $e) {
            \Log::error('Failed to create welcome screen setting', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error(__('Failed to create welcome screen. Please try again.'));
            return back()->withInput();
        }
    }
}

