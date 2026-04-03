<?php

namespace App\Orchid\Layouts\WelcomeScreen;

use Orchid\Screen\Fields\Attach;
use Orchid\Screen\Fields\CheckBox;
use Orchid\Screen\Fields\Input;
use Orchid\Screen\Fields\Select;
use Orchid\Screen\Fields\TextArea;
use Orchid\Screen\Layouts\Rows;
use Orchid\Screen\Fields\Label;

class EditLayout extends Rows
{
    /**
     * @return iterable
     */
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

            Label::make('media_preview')
                ->title(__('Current Media Preview'))
                ->value(function ($model) {
                    if (!isset($model->setting) || !$model->setting->media_url) {
                        return '<p style="color: #999;">No media uploaded yet</p>';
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

            Input::make('setting.media_url')
                ->title(__('Media URL'))
                ->readonly()
                ->help(__('Copy this URL to test in browser')),

            Attach::make('media_id')
                ->title(__('Upload New Media'))
                ->accept('image/*,video/*')
                ->maxSize(50)
                ->help(__('Upload image or video file (max 50MB). Recommended size: 1080x1920')),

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

