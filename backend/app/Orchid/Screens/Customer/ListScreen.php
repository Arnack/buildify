<?php

namespace App\Orchid\Screens\Customer;

use App\Enums\Users\Status;
use App\Enums\Users\Type;
use App\Models\User;
use App\Orchid\Layouts\Customer\FilterLayout;
use App\Orchid\Layouts\Customer\ListLayout;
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
            'customers' => User::with('roles')
                ->filters(FilterLayout::class)
                ->where('type', Type::Customer->value)
                // Показываем всех заказчиков, включая удаленных
                // NOTE: Используем физическую колонку customer_orders_count вместо withCount
                ->defaultSort('id', 'desc')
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
        return __('Customers');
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
                ->route('platform.systems.customers.create'),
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
            FilterLayout::class,
            ListLayout::class,
        ];
    }

    public function remove(User $customer): void
    {
        $customer->update([
            'status' => Status::Deleted->value,
        ]);

        Toast::info(__('Deleted'));
    }

    public function hardDelete(User $customer): void
    {
        // Физическое удаление из БД
        $customerName = $customer->name;
        $customerId = $customer->id;
        
        try {
            // Удаляем связанные данные
            $customer->customerOrders()->delete();
            $customer->tokens()->delete();
            
            // Удаляем самого пользователя
            $customer->delete();
            
            Toast::success(__('Customer :name (ID: :id) has been permanently deleted from database', [
                'name' => $customerName,
                'id' => $customerId,
            ]));
        } catch (\Exception $e) {
            Toast::error(__('Error deleting customer: :error', ['error' => $e->getMessage()]));
        }
    }
}
