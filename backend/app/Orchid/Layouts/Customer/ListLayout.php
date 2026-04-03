<?php

namespace App\Orchid\Layouts\Customer;

use App\Models\User;
use Orchid\Screen\Actions\Button;
use Orchid\Screen\Actions\DropDown;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Layouts\Table;
use Orchid\Screen\TD;

class ListLayout extends Table
{
    /**
     * @var string
     */
    public $target = 'customers';

    /**
     * @return TD[]
     */
    public function columns(): array
    {
        return [
            TD::make()
                ->align(TD::ALIGN_CENTER)
                ->width('100px')
                ->render(function (User $customer) {
                    return DropDown::make()
                        ->icon('options-vertical')
                        ->list([
                            Link::make(__('Edit'))
                                ->route('platform.systems.customers.edit', $customer->id)
                                ->icon('pencil'),

                            Button::make(__('Delete'))
                                ->icon('trash')
                                ->confirm(__('Are you sure?'))
                                ->method('remove', [
                                    'customer' => $customer->id,
                                ]),

                            Button::make(__('Delete Permanently'))
                                ->icon('fire')
                                ->confirm(__('Are you sure you want to permanently delete this customer? This action cannot be undone!'))
                                ->method('hardDelete', [
                                    'customer' => $customer->id,
                                ])
                                ->class('btn-danger'),
                        ]);
                }),

            TD::make('id', __('ID'))->sort(),
            TD::make('name', __('Name'))->sort(),
            TD::make('phone', __('Phone')),
            TD::make('email', __('Email'))->sort(),
            TD::make('telegram', __('Telegram')),
            TD::make('whatsApp', __('WhatsApp')),
            TD::make('facebook', __('Facebook')),
            TD::make('viber', __('Viber')),

            TD::make('orders_count', __('Orders count'))
                ->render(fn (User $user) => $user->customer_orders_count ?? 0),

            TD::make('created_at', __('Registered at')),

//            ●	Last activity date @todo
        ];
    }
}
