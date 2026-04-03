<?php

namespace App\Orchid\Layouts\WelcomeScreen;

use Orchid\Screen\Fields\Attach;
use Orchid\Screen\Fields\CheckBox;
use Orchid\Screen\Fields\Input;
use Orchid\Screen\Fields\Select;
use Orchid\Screen\Fields\TextArea;
use Orchid\Screen\Layouts\Rows;

class CreateLayout extends Rows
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

                    Attach::make('media_id')
                        ->title(__('Media'))
                        ->accept('image/*,video/*')
                        ->maxSize(50)
                        ->help(__('Upload image or video file (max 50MB). Recommended size: 1080x1920')),

                    Select::make('setting.media_type')
                        ->title(__('Media Type'))
                        ->options([
                            'image' => 'Image',
                            'video' => 'Video',
                        ])
                        ->value('image')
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
                ->value('en-US')
                ->required()
                ->help(__('Select language for this welcome screen')),

            CheckBox::make('setting.is_active')
                ->title(__('Active'))
                ->placeholder(__('Is this setting active?'))
                ->sendTrueOrFalse()
                ->checked(true)
                ->help(__('Only active settings will be shown in the app')),
        ];
    }
}

