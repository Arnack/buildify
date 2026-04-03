<?php

namespace App\Orchid\Layouts\WelcomeScreen;

use App\Models\WelcomeScreenSetting;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Actions\DropDown;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Fields\CheckBox;
use Orchid\Screen\Layouts\Table;
use Orchid\Screen\TD;

class ListLayout extends Table
{
    /**
     * Data source.
     *
     * @var string
     */
    protected $target = 'settings';

    /**
     * Get the table cells to be displayed.
     *
     * @return TD[]
     */
    protected function columns(): iterable
    {
        return [
            TD::make('id', 'ID')
                ->sort()
                ->filter(TD::FILTER_TEXT),

            TD::make('title', __('Title'))
                ->render(function (WelcomeScreenSetting $setting) {
                    return Link::make($setting->title ?? __('Untitled'))
                        ->route('platform.systems.welcome-screen.view', $setting);
                }),

            TD::make('language', __('Language'))
                ->sort()
                ->filter(TD::FILTER_TEXT),

            TD::make('media_type', __('Type'))
                ->render(function (WelcomeScreenSetting $setting) {
                    $type = $setting->media_type ?? 'image';
                    $badge = $type === 'video' ? 'bg-primary' : 'bg-info';
                    return '<span class="badge ' . $badge . '">' . ucfirst($type) . '</span>';
                }),

            TD::make('media', __('Media'))
                ->render(function (WelcomeScreenSetting $setting) {
                    if ($setting->media_url) {
                        $linkStart = '<a href="' . htmlspecialchars($setting->media_url) . '" target="_blank" title="' . __('Click to view full media') . '">';
                        $linkEnd = '</a>';
                        
                        if (($setting->media_type ?? 'image') === 'video') {
                            return $linkStart . '<video src="' . htmlspecialchars($setting->media_url) . '" style="max-width: 100px; max-height: 60px; object-fit: cover; cursor: pointer; border-radius: 4px;" muted></video>' . $linkEnd;
                        }
                        return $linkStart . '<img src="' . htmlspecialchars($setting->media_url) . '" style="max-width: 100px; max-height: 60px; object-fit: cover; cursor: pointer; border-radius: 4px;">' . $linkEnd;
                    }
                    return '-';
                }),

            TD::make('is_active', __('Active'))
                ->sort()
                ->render(function (WelcomeScreenSetting $setting) {
                    return $setting->is_active 
                        ? '<span class="badge bg-success">Active</span>' 
                        : '<span class="badge bg-secondary">Inactive</span>';
                }),

            TD::make('created_at', __('Created'))
                ->sort()
                ->render(function (WelcomeScreenSetting $setting) {
                    return $setting->created_at?->toDateTimeString();
                }),

            TD::make(__('Actions'))
                ->align(TD::ALIGN_CENTER)
                ->width('100px')
                ->render(function (WelcomeScreenSetting $setting) {
                    return DropDown::make()
                        ->icon('options-vertical')
                        ->list([
                            Link::make(__('View'))
                                ->icon('eye')
                                ->route('platform.systems.welcome-screen.view', $setting),

                            Link::make(__('Edit'))
                                ->route('platform.systems.welcome-screen.edit', $setting)
                                ->icon('pencil'),

                            Link::make(__('Open Media'))
                                ->icon('link')
                                ->href($setting->media_url ?? '#')
                                ->target('_blank')
                                ->canSee($setting->media_url !== null),

                            Button::make(__('Delete'))
                                ->icon('trash')
                                ->confirm(__('Are you sure you want to delete this setting?'))
                                ->method('remove', [
                                    'setting' => $setting->id,
                                ]),
                        ]);
                }),
        ];
    }
}

