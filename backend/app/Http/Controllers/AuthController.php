<?php

namespace App\Http\Controllers;

use App\Enums\Users\Status;
use App\Http\Requests\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class AuthController extends Controller
{
    public function login(LoginRequest $request)
    {
        $email = strtolower($request->email);
        
        \Log::info('Login attempt', [
            'email' => $email,
            'original_email' => $request->email,
        ]);
        
        $user = User::where('email', $email)->first();
        
        \Log::info('User lookup result', [
            'email' => $email,
            'user_found' => $user !== null,
            'user_id' => $user?->id,
            'user_status' => $user?->status,
            'user_type' => $user?->type,
            'user_verification_status' => $user?->verification_status ?? null,
        ]);
        
        $result = [];
        $code  = 200;
        if ($user === null || $user->status == Status::Deleted->value) {
            \Log::warning('Login failed: User not found or deleted', [
                'email' => $email,
                'user_exists' => $user !== null,
                'user_status' => $user?->status,
            ]);
            
            $code  = 422;
            $result = [
                'success' => false,
                'message' => [
                    'email' => [
                        __('user.user_not_found')
                    ]
                ]
            ];
        } else if (!Hash::check($request->password, $user->password)) {
            \Log::warning('Login failed: Invalid password', [
                'email' => $email,
                'user_id' => $user->id,
            ]);
            $code  = 422;
            $result = [
                'success' => false,
                'message' => [
                    'password' => [
                        __('user.invalid_password')
                    ]
                ]
            ];
        } else {
            \Log::info('Login successful', [
                'email' => $email,
                'user_id' => $user->id,
                'user_type' => $user->type,
                'user_verification_status' => $user->verification_status,
            ]);

            $token = $user->createToken('user');
            $result = [
                'success' => true,
                'user' => $user,
                'token' => $token->plainTextToken
            ];

        }

        return response()->json($result, $code);
    }

    /**
     * @param Request $request
     * @return JsonResponse
     * @throws Throwable
     */
    public function logout(Request $request): JsonResponse
    {
        throw_if(
            auth()->user() === null,
            new BadRequestHttpException(__('user.user_not_found'))
        );

        auth()->user()->tokens()->delete();

        return response()->json([
            'success' => true,
        ]);
    }
}
