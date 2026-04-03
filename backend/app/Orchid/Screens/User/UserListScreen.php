<?php

namespace App\Orchid\Screens\User;

use App\Models\User;
use App\Enums\Users\Status;
use App\Enums\Users\Type;
use App\Orchid\Layouts\User\UserListLayout;
use App\Orchid\Layouts\User\UserFilterLayout;
use Orchid\Screen\Actions\Link;
use Orchid\Screen\Screen;

use Orchid\Support\Facades\Toast;

class UserListScreen extends Screen
{
    /**
     * Fetch data to be displayed on the screen.
     */
    public function query(): iterable
    {
        return [
            'users' => User::with(['roles'])
                ->filters(UserFilterLayout::class)
                // Показываем всех пользователей, включая удаленных
                ->defaultSort('id', 'desc')
                ->paginate()
        ];
    }

    /**
     * The name of the screen displayed in the header.
     */
    public function name(): ?string
    {
        return 'User Management';
    }

    /**
     * The screen's description.
     */
    public function description(): ?string
    {
        return 'Manage all users in the system';
    }

    /**
     * The screen's action buttons.
     */
    public function commandBar(): iterable
    {
        return [
            Link::make('Create User')
                ->icon('bs.plus-circle')
                ->route('platform.users.create')
        ];
    }

    /**
     * The screen's layout elements.
     */
    public function layout(): iterable
    {
        return [
            UserFilterLayout::class,
            UserListLayout::class,
        ];
    }

    /**
     * Activate user
     */
    public function activate($user)
    {
        // Получаем пользователя по ID если передан ID
        if (is_numeric($user)) {
            $user = User::findOrFail($user);
        }
        
        $user->update(['status' => Status::Active->value]);
        Toast::info('User activated successfully');
    }

    /**
     * Deactivate user
     */
    public function deactivate($user)
    {
        // Получаем пользователя по ID если передан ID
        if (is_numeric($user)) {
            $user = User::findOrFail($user);
        }
        
        $user->update(['status' => Status::Inactive->value]);
        Toast::info('User deactivated successfully');
    }

    /**
     * Remove user (soft delete)
     */
    public function remove($user)
    {
        // Получаем пользователя по ID если передан ID
        if (is_numeric($user)) {
            $user = User::findOrFail($user);
        }
        
        $user->update(['status' => Status::Deleted->value]);
        Toast::info('User deleted successfully');
    }

    /**
     * Hard delete user from database
     */
    public function hardDelete($user)
    {
        // Получаем пользователя по ID если передан ID
        if (is_numeric($user)) {
            $user = User::findOrFail($user);
        }
        
        $userName = $user->name;
        $userId = $user->id;
        
        try {
            // Удаляем связанные данные в зависимости от типа пользователя
            if ($user->type == Type::Executor->value) {
                $user->works()->delete();
                $user->executorReviews()->delete();
                $user->executorResponses()->delete();
            } elseif ($user->type == Type::Customer->value) {
                $user->customerOrders()->delete();
            } elseif ($user->type == Type::Mediator->value) {
                $user->mediatorDeals()->delete();
            }
            
            // Удаляем общие данные
            $user->tokens()->delete();
            
            // Удаляем самого пользователя
            $user->delete();
            
            Toast::success(__('User :name (ID: :id) has been permanently deleted from database', [
                'name' => $userName,
                'id' => $userId,
            ]));
        } catch (\Exception $e) {
            Toast::error(__('Error deleting user: :error', ['error' => $e->getMessage()]));
        }
    }
}

