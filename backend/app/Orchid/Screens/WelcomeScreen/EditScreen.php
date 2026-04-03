<?php

namespace App\Orchid\Screens\WelcomeScreen;

use App\Models\WelcomeScreenSetting;
use App\Orchid\Layouts\WelcomeScreen\EditWithCarouselLayout;
use App\Services\FileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Layout;
use Orchid\Screen\Screen;
use Orchid\Support\Facades\Toast;
use Orchid\Attachment\Models\Attachment;

class EditScreen extends Screen
{
    public function __construct(private readonly FileService $fileService)
    {
    }

    private ?WelcomeScreenSetting $setting = null;

    /**
     * Fetch data to be displayed on the screen.
     *
     * @return array
     */
    public function query(WelcomeScreenSetting $setting): iterable
    {
        $this->setting = $setting;
        
        // Загружаем связи media и attachment для отображения URL
        $setting->load(['media', 'attachment']);

        // Извлекаем ID изображений из карусели для предзагрузки в поле
        $carouselImageIds = [];
        if ($setting->carousel && is_array($setting->carousel)) {
            foreach ($setting->carousel as $item) {
                if (isset($item['id'])) {
                    $carouselImageIds[] = $item['id'];
                }
            }
        }

        return [
            'setting' => $setting,
            // Предзагрузка Attach для fallback-медиа
            'media_id' => $setting->media_id,
            // Предзагрузка Attach для карусели
            'carousel_images' => $carouselImageIds,
        ];
    }

    /**
     * Display header name.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return __('Edit Welcome Screen Setting');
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
            Link::make(__('View Media'))
                ->icon('eye')
                ->href($this->setting?->media_url ?? '#')
                ->target('_blank')
                ->canSee($this->setting !== null && $this->setting->media_url !== null),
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

    public function save(WelcomeScreenSetting $setting, Request $request): RedirectResponse
    {
        try {
            $setting = DB::transaction(function () use ($setting, $request) {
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
                
                // Если чекбокс не отмечен, он не приходит в запросе, устанавливаем false
                if (!isset($data['is_active'])) {
                    $data['is_active'] = false;
                }

                // Обработка fallback-медиа через Attach: поддержка загрузки и удаления
                if ($request->has('media_id')) {
                    $mediaId = $request->get('media_id');
                    $data['media_id'] = ($mediaId && (int)$mediaId !== 0) ? (int)$mediaId : null;
                }

                // Обрабатываем карусель изображений
                $carouselImages = (array) ($request->get('carousel_images', []));

                if (count($carouselImages) > 0) {
                    // Пользователь мог задать порядок вручную через inputs: carousel_orders[id] => order
                    $ordersById = (array) $request->get('carousel_orders', []);
                    $carouselData = [];
                    
                    foreach ($carouselImages as $index => $attachmentId) {
                        $attachment = Attachment::find($attachmentId);
                        if ($attachment) {
                            $imageUrl = $attachment->url();
                            
                            // Формируем полный URL
                            if (!str_starts_with($imageUrl, 'http')) {
                                $baseUrl = config('app.url');
                                $imageUrl = $baseUrl . $imageUrl;
                            }
                            
                            // Заменяем localhost на 10.0.2.2 для Android эмулятора
                            $imageUrl = str_replace(['localhost:3000', 'localhost'], ['10.0.2.2:3000', '10.0.2.2'], $imageUrl);
                            
                            // Используем существующие title/description для конкретного изображения, если они есть
                            $existingItem = null;
                            if ($setting->carousel && is_array($setting->carousel)) {
                                foreach ($setting->carousel as $item) {
                                    if (isset($item['id']) && $item['id'] == $attachmentId) {
                                        $existingItem = $item;
                                        break;
                                    }
                                }
                            }
                            
                            $carouselData[] = [
                                'id' => $attachmentId,
                                'image_url' => $imageUrl,
                                'title' => $existingItem['title'] ?? ($data['title'] ?? 'Welcome to Buildlify'),
                                'description' => $existingItem['description'] ?? ($data['description'] ?? 'Find the best performers'),
                                'order' => isset($ordersById[$attachmentId]) ? (int)$ordersById[$attachmentId] : $index,
                            ];
                        }
                    }
                    
                    // Сортируем по order перед сохранением
                    usort($carouselData, function($a, $b) {
                        return ($a['order'] ?? 0) <=> ($b['order'] ?? 0);
                    });

                    $data['carousel'] = $carouselData;
                } else {
                    // Пустой список означает, что пользователь удалил все изображения
                    $data['carousel'] = null;
                }

                $setting->update($data);

                return $setting->refresh();
            });

            Toast::success(__('Welcome screen setting updated successfully'));

            return redirect()->route('platform.systems.welcome-screen');
        } catch (\Illuminate\Validation\ValidationException $e) {
            Toast::error(__('Validation failed. Please check all required fields.'));
            return back()->withErrors($e->errors())->withInput();
        } catch (\Exception $e) {
            \Log::error('Failed to update welcome screen setting', [
                'setting_id' => $setting->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            Toast::error(__('Failed to update welcome screen. Please try again.'));
            return back()->withInput();
        }
    }
}

