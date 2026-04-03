<?php

namespace App\Orchid\Screens\Partner;

use App\Models\Partner;
use App\Orchid\Layouts\PartnerListLayout;
use Orchid\Screen\Actions\Link;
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
            'partners' => Partner::with(['manager', 'user'])
                ->where('partner_level', 2) // ✅ Показываем только партнеров, исключаем менеджеров (partner_level = 1)
                ->orderBy('total_earnings', 'desc')
                ->paginate()
        ];
    }

    /**
     * The name of the screen displayed in the header.
     *
     * @return string|null
     */
    public function name(): ?string
    {
        return 'Partners Management';
    }

    /**
     * The screen's action buttons.
     *
     * @return \Orchid\Screen\Action[]
     */
    public function commandBar(): iterable
    {
        return [
            Link::make('Create Partner')
                ->icon('bs.plus-circle')
                ->route('platform.partners.create'),
        ];
    }

    /**
     * The screen's layout elements.
     *
     * @return \Orchid\Screen\Layout[]|string[]
     */
    public function layout(): iterable
    {
        return [
            PartnerListLayout::class
        ];
    }

    /**
     * Удаление партнера
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\RedirectResponse|void
     */
    public function remove(\Illuminate\Http\Request $request)
    {
        $partnerId = $request->get('id');
        $partner = Partner::find($partnerId);
        
        if (!$partner) {
            Toast::error('Partner not found');
            return;
        }

        try {
            $partner->delete();
            Toast::info(__('Partner was removed'));
        } catch (\Exception $e) {
            Toast::error('Error deleting partner: ' . $e->getMessage());
        }

        return redirect()->route('platform.partners');
    }

    /**
     * Активировать/деактивировать партнера
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\RedirectResponse|void
     */
    public function toggleStatus(\Illuminate\Http\Request $request)
    {
        $partnerId = $request->get('id');
        $partner = Partner::find($partnerId);
        
        if (!$partner) {
            Toast::error('Partner not found');
            return;
        }

        try {
            $partner->update(['is_active' => !$partner->is_active]);
            
            $status = $partner->is_active ? 'activated' : 'deactivated';
            Toast::info(__("Partner was {$status}"));
        } catch (\Exception $e) {
            Toast::error('Error updating partner status: ' . $e->getMessage());
        }

        return redirect()->route('platform.partners');
    }
}
