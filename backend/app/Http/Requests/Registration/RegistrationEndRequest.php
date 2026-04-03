<?php

namespace App\Http\Requests\Registration;

use App\Enums\Users\Type;
use App\Http\Requests\CustomFromRequest;
use App\Rules\PhoneNumberCheck;
use Illuminate\Validation\Rule;

class RegistrationEndRequest extends CustomFromRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules(): array
    {
        $rules = [
            'email' => ['required'],
            'name' => ['required'],
            'password' => ['required', 'min:8', 'regex:/^[\x20-\x7E]+$/'],
            'confirmed_password' => ['required'],
            'promo_code' => ['nullable'],
            'partner_id' => ['nullable', 'string', 'exists:partners,partner_id'],
            'referral_source' => ['nullable', 'string', 'in:mobile_app,web,direct,ios,android'],
            'campaign' => ['nullable', 'string'],
            'device' => ['nullable', 'string'],
            'code' => ['required', 'integer'],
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
            'name.required' => __('user.missing_name'),
            'password.required' => __('user.password_is_missing'),
            'password.min' => __('user.minimum_password_length_8_characters'),
            'password.regex' => __('user.invalid_password_format'),
            'confirmed_password.required' => __('user.password_is_missing'),
            'code.required' => __('user.code_missing'),
            'code.integer' => __('user.invalid_code_format'),
            'phone.required' => __('user.missing_name'),
        ];
    }
}
