<?php

namespace App\Services;

use App\Enums\Users\Status;
use App\Enums\Users\Type;
use App\Enums\Users\VerificationStatus;
use App\Http\Requests\Registration\ChangePasswordRequest;
use App\Http\Requests\Registration\PasswordRecoveryRequest;
use App\Http\Requests\Registration\RegistrationEndRequest;
use App\Http\Requests\Registration\RegistrationStartRequest;
use App\Mail\SendVerificationCode;
use App\Models\User;
use App\Models\UserWork;
use App\Models\WorkType;
use App\Models\Verification;
use App\Services\PartnerProgramService;
use Exception;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Throwable;

class UserRegistrationService
{
    /**
     * @param RegistrationStartRequest $request
     * @return string
     * @throws Throwable
     */
    public function start(RegistrationStartRequest $request): string
    {
        $this->checkPassword($request->password, $request->confirmed_password);

        $this->sendNewVerificationCode($request->email);

        return __('user.registration_code_sent_by_email');
    }

    /**
     * @param RegistrationEndRequest $request
     * @return void
     * @throws Throwable
     */
    public function end(RegistrationEndRequest $request): void
    {
        \Log::info('Registration end started', [
            'email' => strtolower($request->email),
            'type' => $request->type,
            'has_work_types' => !empty($request->work_types),
            'timestamp' => now()->toIso8601String(),
        ]);

        $this->checkPassword($request->password, $request->confirmed_password);

        // Используем блокировку базы данных для предотвращения race conditions
        \DB::beginTransaction();
        
        try {
            $verification = Verification::where('email', strtolower($request->email))
                ->lockForUpdate() // Блокируем запись для предотвращения параллельных запросов
                ->first();

            \Log::info('Verification record fetched', [
                'email' => strtolower($request->email),
                'verification_exists' => $verification !== null,
                'code_match' => $verification ? ($verification->code === $request->code) : false,
                'attempts' => $verification?->attempts ?? 'N/A',
            ]);

            throw_if(
                $verification === null,
                new BadRequestHttpException(__('user.invalid_verification_code'))
            );

            // Проверяем время жизни кода (добавим в миграцию позже)
            if (method_exists($verification, 'isExpired') && $verification->isExpired()) {
                \Log::warning('Verification code expired', [
                    'email' => strtolower($request->email),
                    'created_at' => $verification->created_at,
                ]);
                throw new BadRequestHttpException(__('user.verification_code_expired'));
            }

            if ($verification->code !== $request->code) {
                $verification->update(['attempts' => $verification->attempts + 1]);
                
                \Log::warning('Invalid verification code attempt', [
                    'email' => strtolower($request->email),
                    'attempts' => $verification->attempts + 1,
                ]);
            }

            throw_if(
                $verification->code !== $request->code,
                new BadRequestHttpException(__('user.invalid_verification_code'))
            );

            throw_if(
                $verification->attempts > 3,
                new BadRequestHttpException(__('user.maximum_number_of_water_codes_has_been_exceeded'))
            );

            // КРИТИЧНО: Проверяем существование пользователя ВНУТРИ транзакции
            // Проверяем ЛЮБОГО пользователя с таким email (не только активного)
            $existingUser = User::where('email', strtolower($request->email))
                ->lockForUpdate()
                ->first();

            if ($existingUser) {
                \Log::warning('User already exists during registration', [
                    'email' => strtolower($request->email),
                    'user_id' => $existingUser->id,
                    'user_status' => $existingUser->status,
                ]);
                
                // Если пользователь уже существует с таким email, это ошибка
                // Нельзя создать пользователя с уже существующим email
                $verification->delete();
                \DB::commit();
                
                throw new BadRequestHttpException(__('user.user_with_this_email_already_exists'));
            }

            // Проверяем телефон (проверяем ЛЮБОГО пользователя, не только активного)
            $existingPhone = User::where('phone', $request->phone)
                ->lockForUpdate()
                ->first();

            throw_if(
                $existingPhone !== null,
                new BadRequestHttpException(__('user.user_with_this_phone_already_exists'))
            );

            // Определяем статус верификации в зависимости от типа пользователя
            // Для исполнителей: NotUploaded (4) - лицензия ещё не загружена
            // Для заказчиков: NotRequired (3) - верификация не требуется
            $verificationStatus = $request->type == Type::Executor->value 
                ? VerificationStatus::NotUploaded->value 
                : VerificationStatus::NotRequired->value;

            $userData = [
                'name' => $request->name,
                'phone' => $request->phone,
                'type' => $request->type,
                'verification_status' => $verificationStatus,
                'status' => Status::Active->value,
                'email_verified_at' => time(),
                'password' => Hash::make($request->password),
            ];

            // Добавляем birth_date только для заказчиков
            if ($request->type == Type::Customer->value && $request->birth_date) {
                $userData['birth_date'] = $request->birth_date;
            }

            \Log::info('Creating new user', [
                'email' => strtolower($request->email),
                'type' => $request->type,
            ]);

            // Создаём пользователя (НЕ updateOrCreate для избежания race condition)
            $user = User::create(array_merge(
                ['email' => strtolower($request->email)],
                $userData
            ));

            \Log::info('User created successfully', [
                'user_id' => $user->id,
                'email' => $user->email,
            ]);

            // Сохраняем типы работ для исполнителей
            if ($request->type == Type::Executor->value && $request->work_types) {
                \Log::info('Adding work types for executor', [
                    'user_id' => $user->id,
                    'work_types_count' => count($request->work_types),
                ]);
                
                // Очищаем старые типы работ
                $user->works()->delete();
                
                // Добавляем новые
                foreach ($request->work_types as $workTypeKey) {
                    // Находим тип работы и его направление
                    $workType = WorkType::where('key', $workTypeKey)->first();
                    if ($workType) {
                        $workDirection = $workType->workDirection;
                        $user->works()->create([
                            'direction' => $workDirection ? $workDirection->key : $workTypeKey,
                            'type' => $workTypeKey,
                        ]);
                    }
                }
                
                \Log::info('Work types added successfully', [
                    'user_id' => $user->id,
                ]);
            }

            // ===== REFERRAL SYSTEM INTEGRATION =====
            
            // Создаём промокод для нового пользователя
            $referralService = app(ReferralService::class);
            $referralService->createReferralCode($user);
            
            \Log::info('Referral code created', [
                'user_id' => $user->id,
            ]);
            
            // Обрабатываем реферальную регистрацию если указан промокод
            if ($request->promo_code && $request->type == Type::Executor->value) {
                $referralService->processReferralRegistration($user, $request->promo_code);
                
                \Log::info('Referral registration processed', [
                    'user_id' => $user->id,
                    'promo_code' => $request->promo_code,
                ]);
            }

            // ===== PARTNER PROGRAM INTEGRATION =====
            // Обрабатываем регистрацию через партнерскую программу
            if ($request->partner_id) {
                $partnerService = app(PartnerProgramService::class);
                $partnerService->handleUserRegistration($user, $request->partner_id, [
                    'source' => $request->referral_source ?? 'direct',
                    'campaign' => $request->campaign ?? null,
                    'device' => $request->device ?? null,
                ]);
                
                \Log::info('User registered through partner program', [
                    'user_id' => $user->id,
                    'partner_id' => $request->partner_id,
                ]);
            }

            // Удаляем верификацию только после успешного создания пользователя
            $verification->delete();
            
            \Log::info('Verification deleted, committing transaction', [
                'user_id' => $user->id,
            ]);
            
            \DB::commit();
            
            \Log::info('Registration completed successfully', [
                'user_id' => $user->id,
                'email' => $user->email,
                'type' => $user->type,
            ]);
            
        } catch (\Exception $e) {
            \DB::rollBack();
            
            \Log::error('Registration failed with exception', [
                'email' => strtolower($request->email),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            
            throw $e;
        }
    }

    /**
     * @param PasswordRecoveryRequest $request
     * @return string
     * @throws Exception
     */
    public function passwordRecovery(PasswordRecoveryRequest $request): string
    {
        // Проверяем, что пользователь с таким email существует, прежде чем отправлять код
        $user = User::where('email', strtolower($request->email))->first();
        
        throw_if(
            $user === null,
            new BadRequestHttpException(__('user.user_with_this_email_does_not_exist'))
        );

        $this->sendNewVerificationCode($request->email);

        return __('user.password_recovery_code_sent_by_email');
    }

    /**
     * @param string $email
     * @return void
     * @throws Exception
     */
    public function sendNewVerificationCode(string $email): void
    {
        $code = $this->generateCode();
        $expiresAt = now()->addMinutes(15); // Код действителен 15 минут

        \Log::info('Sending new verification code', [
            'email' => strtolower($email),
            'code' => $code, // В продакшене лучше не логировать код
            'expires_at' => $expiresAt->toIso8601String(),
        ]);

        Verification::updateOrCreate(
            ['email' => strtolower($email),],
            [
                'code' => $code, 
                'attempts' => 0,
                'expires_at' => $expiresAt,
            ]
        );

        Mail::to($email)->send(new SendVerificationCode($code));
        
        \Log::info('Verification code sent successfully', [
            'email' => strtolower($email),
        ]);
    }

    /**
     * @param ChangePasswordRequest $request
     * @return string
     * @throws Throwable
     */
    public function changePassword(ChangePasswordRequest $request): string
    {
        $this->checkPassword($request->password, $request->confirmed_password);

        $verification = Verification::where('email', strtolower($request->email))->first();

        throw_if(
            $verification === null,
            new BadRequestHttpException(__('user.invalid_verification_code'))
        );

        if ($verification->code !== $request->code) {
            $verification->update(['attempts' => $verification->attempts + 1]);
        }

        throw_if(
            $verification->code !== $request->code,
            new BadRequestHttpException(__('user.invalid_verification_code'))
        );

        throw_if(
            $verification->attempts > 3,
            new BadRequestHttpException(__('user.maximum_number_of_water_codes_has_been_exceeded'))
        );

        $user = User::where('email', strtolower($request->email))->first();
        $result = $user->update(['password' => Hash::make($request->password)]);

        throw_if(
            $result === false,
            new BadRequestHttpException(__('user.failed_to_change_password'))
        );

        $verification->delete();

        return __('user.password_changed_successfully');
    }

    /**
     * @return int
     * @throws Exception
     */
    private function generateCode(): int
    {
        return random_int(1000, 9999);
    }

    /**
     * @param string $password
     * @param string $confirmed_password
     * @return void
     * @throws Throwable
     */
    private function checkPassword(string $password, string $confirmed_password): void
    {
        throw_if(
            $password !== $confirmed_password,
            new BadRequestHttpException(__('user.passwords_dont_match'))
        );
    }
}
