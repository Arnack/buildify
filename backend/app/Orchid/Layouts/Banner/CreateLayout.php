<?php

namespace App\Orchid\Layouts\Banner;

use App\Enums\Banner\ForWhom;
use App\Enums\Banner\Status;
use Orchid\Screen\Fields\Attach;
use Orchid\Screen\Fields\Input;
use Orchid\Screen\Fields\Select;
use Orchid\Screen\Fields\TextArea;
use Orchid\Screen\Layouts\Rows;
use ReflectionException;

class CreateLayout extends Rows
{
    /**
     * @return iterable
     * @throws ReflectionException
     */
    protected function fields(): iterable
    {
        return [
            Input::make('banner.name')
                ->title(__('Name'))
                ->placeholder(__('Enter banner name'))
                ->required(),

            Attach::make('image_id')
                ->title(__('Image / Video'))
                ->accept('image/*,video/*')
                ->maxSize(10240),

            TextArea::make('banner.description')
                ->title(__('Description'))
                ->placeholder(__('Enter banner description')),

            Input::make('banner.priority')
                ->type('number')
                ->title(__('Priority'))
                ->value(0)
                ->help(__('Higher priority banners are shown first')),

            Select::make('banner.for_whom')
                ->title(__('For whom'))
                ->fromEnum(ForWhom::class),

            Select::make('banner.status')
                ->title(__('Status'))
                ->fromEnum(Status::class),
        ];
    }
}
