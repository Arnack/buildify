<?php

namespace App\Http\Requests\Registration;

use App\Enums\Users\Type;
use App\Http\Requests\CustomFromRequest;
use App\Rules\PhoneNumberCheck;
use Illuminate\Validation\Rule;

class RegistrationStartRequest extends CustomFromRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Prepare the data for validation.
     * Приводим email к lowercase перед валидацией
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('email')) {
            $this->merge([
                'email' => strtolower($this->email),
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules(): array
    {
        /*
            Password requirements:
            - Minimum 8 characters
            - Latin letters only (no Cyrillic)
            - Can include: letters, numbers, special characters
         */

        $rules = [
            'email' => ['required', 'email:rfc,dns'],
            'name' => ['required'],
            'password' => ['required', 'min:8', 'regex:/^[\x20-\x7E]+$/'],
            'confirmed_password' => ['required'],
            'promo_code' => ['nullable'],
            'type' => ['required', Rule::in(Type::registrationTypes())],
            'phone' => ['required', new PhoneNumberCheck()],
        ];

        return $rules;
    }

    public function messages(): array
    {
        return [
            'email.required' => __('user.email_is_missing'),
            'email.unique' => __('user.user_with_this_email_already_exists'),
            'email.email' => __('user.invalid_email_format'),
            'name.required' => __('user.missing_name'),
            'phone.required' => __('user.missing_name'),
            'password.required' => __('user.password_is_missing'),
            'password.min' => __('user.minimum_password_length_8_characters'),
            'password.regex' => __('user.invalid_password_format'),
            'confirmed_password.required' => __('user.password_is_missing'),
        ];
    }
}
