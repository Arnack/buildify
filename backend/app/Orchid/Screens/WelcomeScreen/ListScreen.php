<?php

namespace App\Orchid\Screens\WelcomeScreen;

use App\Models\WelcomeScreenSetting;
use App\Orchid\Layouts\WelcomeScreen\ListLayout;
use Orchid\Screen\Action;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Layout;
use Orchid\Screen\Screen;
use Orchid\Support\Facades\Toast;

class ListScreen extends Screen
{
    /**
     * Fetch data to be displayed on the screen.
     *
     * @return array
     */
    public function query(): iterable
    {
        return [
            'settings' => WelcomeScreenSetting::query()
                ->with('media')
                ->latest()
                ->paginate(),
        ];
    }

    /**
     * Display header name.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return __('Welcome Screen Settings');
    }

    /**
     * Display header description.
     *
     * @return string|null
     */
    public function description(): ?string
    {
        return __('Configure welcome screen for mobile app');
    }

    /**
     * Button commands.
     *
     * @return Action[]
     */
    public function commandBar(): iterable
    {
        return [
            Link::make(__('Create'))
                ->icon('plus')
                ->route('platform.systems.welcome-screen.create'),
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
            ListLayout::class,
        ];
    }

    public function remove(WelcomeScreenSetting $setting): void
    {
        $setting->delete();
        Toast::info(__('Deleted'));
    }
}



