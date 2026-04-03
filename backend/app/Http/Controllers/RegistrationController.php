<?php

namespace App\Http\Controllers;

use App\Enums\Users\Status;
use App\Http\Requests\Registration\ChangePasswordRequest;
use App\Http\Requests\Registration\PasswordRecoveryRequest;
use App\Http\Requests\Registration\RegistrationEndRequest;
use App\Http\Requests\Registration\RegistrationStartRequest;
use App\Models\User;
use App\Services\UserRegistrationService;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class RegistrationController extends Controller
{
    private $registrationService;

    public function __construct(UserRegistrationService $registrationService)
    {
        $this->registrationService = $registrationService;
    }

    public function start(RegistrationStartRequest $request)
    {
        // Проверяем ЛЮБОГО пользователя с таким email/phone (не только активного)
        $userEmailCount = User::where('email', strtolower($request->email))->count();
        $userPhoneCount = User::where('phone', $request->phone)->count();

        throw_if(
            $userEmailCount > 0,
            new BadRequestHttpException(__('user.user_with_this_email_already_exists'))
        );

        throw_if(
            $userPhoneCount > 0,
            new BadRequestHttpException(__('user.user_with_this_phone_already_exists'))
        );

        $result = $this->registrationService->start($request);

        return response()->json([
            'success' => true,
            'result' => $result
        ]);
    }

    public function end(RegistrationEndRequest $request)
    {
        // ✅ ИСПРАВЛЕНО: Убрали проверку отсюда, так как она теперь внутри транзакции в сервисе
        // Это обеспечивает идемпотентность - повторные запросы с тем же кодом не будут падать
        
        \Log::info('RegistrationController::end called', [
            'email' => strtolower($request->email),
        ]);

        // Вызываем сервис, который обрабатывает регистрацию внутри транзакции
        $this->registrationService->end($request);

        // Получаем пользователя (может быть как новый, так и существующий благодаря идемпотентности)
        $user = User::where('email', strtolower($request->email))->first();

        // Проверяем, что пользователь существует после вызова сервиса
        throw_if(
            $user === null,
            new BadRequestHttpException(__('user.error_during_registration'))
        );

        \Log::info('Registration completed, creating token', [
            'user_id' => $user->id,
            'email' => $user->email,
        ]);

        $token = $user->createToken('user');

        return response()->json([
            'success' => true,
            'user' => $user,
            'token' => $token->plainTextToken
        ]);
    }

    public function passwordRecovery(PasswordRecoveryRequest $request)
    {
        $result = $this->registrationService->passwordRecovery($request);

        return response()->json([
            'success' => true,
            'result' => $result
        ]);
    }

    public function changePassword(ChangePasswordRequest $request)
    {
        $result = $this->registrationService->changePassword($request);

        return response()->json([
            'success' => true,
            'result' => $result,
        ]);
    }
}
