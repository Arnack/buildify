<?php

namespace App\Orchid\Layouts\WelcomeScreen;

use Orchid\Screen\Fields\Attach;
use Orchid\Screen\Fields\CheckBox;
use Orchid\Screen\Fields\Input;
use Orchid\Screen\Fields\Label;
use Orchid\Screen\Fields\Select;
use Orchid\Screen\Fields\TextArea;
use Orchid\Screen\Layouts\Rows;

class EditWithCarouselLayout extends Rows
{
    protected function fields(): iterable
    {
        return [
            Input::make('setting.title')
                ->title(__('Title'))
                ->placeholder(__('Enter title for welcome screen'))
                ->help(__('This will be shown on the welcome screen')),

            TextArea::make('setting.description')
                ->title(__('Description'))
                ->placeholder(__('Enter description'))
                ->help(__('This will be shown below the title'))
                ->rows(3),

            Label::make('carousel_help')
                ->title(__('Carousel Images'))
                ->value(__('Upload multiple images for the carousel. Each image can have its own title and description.')),

            Attach::make('carousel_images')
                ->title(__('Carousel Images'))
                ->accept('image/*')
                ->maxSize(10)
                ->multiple()
                ->help(__('Upload multiple images for the carousel (max 10MB each). Recommended size: 1080x1920')),

            Label::make('carousel_preview')
                ->title(__('Current Carousel'))
                ->value(function ($model) {
                    // Скрываем служебные сообщения — не показываем ничего, если карусель пустая
                    if (!isset($model->setting) || empty($model->setting->carousel)) {
                        return '';
                    }

                    $carousel = $model->setting->carousel;
                    $html = '<div style="margin-top: 10px;">';
                    $html .= '<div style="display: flex; flex-wrap: wrap; gap: 10px;">';

                    foreach ($carousel as $index => $item) {
                        $imageUrl = $item['image_url'] ?? '';
                        $title = $item['title'] ?? '';
                        $description = $item['description'] ?? '';
                        $order = ($item['order'] ?? $index) + 1;
                        $id = $item['id'] ?? null;

                        if ($imageUrl) {
                            $html .= '<div style="border: 1px solid #e6e6e6; border-radius: 8px; padding: 10px; width: 200px; text-align: center; position: relative; background:#fff;">'
                                . '<div style="position: absolute; top: 5px; left: 5px; background: #3579F5; color: #fff; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600;">' . $order . '</div>'
                                . '<img src="' . htmlspecialchars($imageUrl) . '" style="width: 100%; height: 150px; object-fit: cover; border-radius: 4px;" />'
                                . '<p style="margin: 6px 0 2px; font-weight: 600; font-size: 12px; color: #333;">' . htmlspecialchars($title) . '</p>'
                                . '<p style="margin: 0; font-size: 11px; color: #7a7a7a;">' . htmlspecialchars($description) . '</p>'
                                . ($id ? '<div style="margin-top:8px; display:flex; align-items:center; gap:6px; justify-content:center;">'
                                    . '<label style="font-size:11px;color:#666">' . __('Order') . '</label>'
                                    . '<input type="number" min="0" step="1" name="carousel_orders[' . (int)$id . ']" value="' . (int)($item['order'] ?? $index) . '" style="width:64px;height:28px;font-size:12px;padding:2px 6px;border:1px solid #e0e0e0;border-radius:6px;" />'
                                    . '</div>' : '')
                                . '</div>';
                        }
                    }

                    $html .= '</div>';
                    $html .= '<p style="color:#8a8a8a;font-size:11px;margin-top:8px;">' . __('Tip: You can set a custom order using the number fields above. Lower numbers go first.') . '</p>';
                    $html .= '</div>';
                    return $html;
                }),

            Label::make('main_media_section')
                ->title(__('Main Media (Fallback)'))
                ->value(''),

            Label::make('media_preview')
                ->title(__('Current Media Preview'))
                ->value(function ($model) {
                    if (!isset($model->setting) || !$model->setting->media_url) {
                        return '';
                    }
                    
                    $url = $model->setting->media_url;
                    $type = $model->setting->media_type ?? 'image';
                    
                    if ($type === 'video') {
                        return '<div style="margin-top: 10px;">
                            <video controls style="max-width: 100%; max-height: 400px; border-radius: 8px;">
                                <source src="' . htmlspecialchars($url) . '" type="video/mp4">
                                Your browser does not support video playback.
                            </video>
                            <p style="margin-top: 10px;"><a href="' . htmlspecialchars($url) . '" target="_blank">Open in new tab</a></p>
                        </div>';
                    } else {
                        return '<div style="margin-top: 10px;">
                            <img src="' . htmlspecialchars($url) . '" style="max-width: 100%; max-height: 400px; border-radius: 8px;" />
                            <p style="margin-top: 10px;"><a href="' . htmlspecialchars($url) . '" target="_blank">Open in new tab</a></p>
                        </div>';
                    }
                }),

            Attach::make('media_id')
                ->title(__('Upload New Fallback Media'))
                ->accept('image/*,video/*')
                ->maxSize(50)
                ->help(__('Upload image or video file (max 50MB). This will be used if carousel is empty. Recommended size: 1080x1920')),

            Select::make('setting.media_type')
                ->title(__('Media Type'))
                ->options([
                    'image' => 'Image',
                    'video' => 'Video',
                ])
                ->required()
                ->help(__('Select whether this is an image or video')),

            Select::make('setting.language')
                ->title(__('Language'))
                ->options([
                    'en-US' => 'English',
                    'ar-SA' => 'Arabic (العربية)',
                    'ru-RU' => 'Russian (Русский)',
                    'uk-UA' => 'Ukrainian (Українська)',
                    'es-ES' => 'Spanish (Español)',
                    'zh-CN' => 'Chinese (中文)',
                ])
                ->required()
                ->help(__('Select language for this welcome screen')),

            CheckBox::make('setting.is_active')
                ->title(__('Active'))
                ->placeholder(__('Is this setting active?'))
                ->sendTrueOrFalse()
                ->help(__('Only active settings will be shown in the app')),
        ];
    }
}

