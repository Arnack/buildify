<?php

namespace App\Http\Requests\Order;

use App\Http\Requests\CustomFromRequest;
use App\Services\WorkService;
use Illuminate\Validation\Rule;

class StoreRequest extends CustomFromRequest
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
            // === ОСНОВНАЯ ИНФОРМАЦИЯ ===
            'title' => 'required|string|max:255',
            'work_direction' => ['required', 'integer', 'exists:work_directions,id'],
            'work_type' => ['required', 'integer', 'exists:work_types,id'],
            'description' => 'nullable|string|max:1000',
            
            // === АДРЕС И ЛОКАЦИЯ ===
            'city' => 'required|string|max:255',
            'address' => 'required|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            
            // === ДЕТАЛИ ЖИЛЬЯ ===
            'housing_type' => 'nullable|in:apartment,house,commercial',
            'ceiling_height' => 'nullable|string|max:50',
            'total_area' => 'nullable|string|max:50',
            
            // === ДАТА И ВРЕМЯ (упрощенная версия - только дата начала) ===
            'date_type' => 'nullable|in:single',
            'work_date' => 'required|date',
            
            // === БЮДЖЕТ ===
            'max_amount' => 'required|numeric|min:1',
            
            // === ВЛОЖЕНИЯ ===
            'attachments' => 'nullable|array',
            'attachments.*' => ['integer', 'exists:App\Models\File,id'],
            
            // === УДАЛЕННЫЕ ПОЛЯ (nullable для обратной совместимости) ===
            // full_address - убрано
            // housing_condition - убрано
            // housing_preparation_level - убрано
            // bathroom_type - убрано
            // work_time - убрано
            // start_date, start_time, end_date, end_time - убрано

        ];

        return $rules;
    }

    public function messages(): array
    {
        return [
            // === ОСНОВНАЯ ИНФОРМАЦИЯ ===
            'title.required' => 'Название заказа обязательно для заполнения',
            'title.string' => 'Название заказа должно быть строкой',
            'title.max' => 'Название заказа не должно превышать 255 символов',

            'work_direction.required' => 'Направление работ обязательно для заполнения',
            'work_direction.integer' => 'Направление работ должно быть числом',
            'work_direction.exists' => 'Выбранное направление работ не существует',

            'work_type.required' => 'Тип работ обязателен для заполнения',
            'work_type.integer' => 'Тип работ должен быть числом',
            'work_type.exists' => 'Выбранный тип работ не существует',

            'description.string' => 'Описание должно быть строкой',
            'description.max' => 'Описание не должно превышать 1000 символов',

            // === АДРЕС И ЛОКАЦИЯ ===
            'city.required' => 'Город обязателен для заполнения',
            'city.string' => 'Город должен быть строкой',
            'city.max' => 'Название города не должно превышать 255 символов',

            'address.required' => 'Адрес обязателен для заполнения',
            'address.string' => 'Адрес должен быть строкой',
            'address.max' => 'Адрес не должен превышать 255 символов',

            'latitude.numeric' => 'Широта должна быть числом',
            'latitude.between' => 'Широта должна быть в диапазоне от -90 до 90',

            'longitude.numeric' => 'Долгота должна быть числом',
            'longitude.between' => 'Долгота должна быть в диапазоне от -180 до 180',

            // === ДЕТАЛИ ЖИЛЬЯ ===
            'housing_type.in' => 'Тип жилья должен быть: квартира, дом или коммерческое помещение',
            'ceiling_height.string' => 'Высота потолков должна быть строкой',
            'ceiling_height.max' => 'Высота потолков не должна превышать 50 символов',
            'total_area.string' => 'Общая площадь должна быть строкой',
            'total_area.max' => 'Общая площадь не должна превышать 50 символов',

            // === ДАТА И ВРЕМЯ ===
            'date_type.in' => 'Тип даты должен быть: одна дата',
            'work_date.required' => 'Дата начала работ обязательна для заполнения',
            'work_date.date' => 'Дата начала работ должна быть корректной датой',

            // === БЮДЖЕТ ===
            'max_amount.required' => 'Бюджет обязателен для заполнения',
            'max_amount.numeric' => 'Бюджет должен быть числом',
            'max_amount.min' => 'Бюджет должен быть не менее 1',

            // === ВЛОЖЕНИЯ ===
            'attachments.array' => 'Вложения должны быть массивом',
            'attachments.*.integer' => 'ID файла должен быть числом',
            'attachments.*.exists' => 'Файл не найден',
        ];
    }
}
