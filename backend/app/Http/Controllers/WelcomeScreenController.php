<?php

namespace App\Http\Controllers;

use App\Models\WelcomeScreenSetting;
use Illuminate\Http\JsonResponse;

class WelcomeScreenController extends Controller
{
    public function getSettings(): JsonResponse
    {
        // Получаем активную настройку (если их несколько, берем последнюю)
        $setting = WelcomeScreenSetting::with(['media', 'attachment'])
            ->where('is_active', true)
            ->latest()
            ->first();

        if (!$setting) {
            return response()->json([
                'success' => true,
                'result' => null,
            ]);
        }

        return response()->json([
            'success' => true,
            'result' => [
                'id' => $setting->id,
                'title' => $setting->title,
                'description' => $setting->description,
                'media_url' => $setting->getMediaUrlForMobile(), // Используем метод для мобильного API
                'media_type' => $setting->getRealMediaType(), // Используем реальный тип на основе расширения
                'language' => $setting->language,
                'carousel' => $setting->carousel, // Добавляем карусель
            ],
        ]);
    }

    public function getSettingsByLanguage(string $language): JsonResponse
    {
        $setting = WelcomeScreenSetting::with(['media', 'attachment'])
            ->where('is_active', true)
            ->where('language', $language)
            ->latest()
            ->first();

        if (!$setting) {
            // Если нет настройки для конкретного языка, возвращаем дефолтную
            $setting = WelcomeScreenSetting::with(['media', 'attachment'])
                ->where('is_active', true)
                ->where('language', 'en-US')
                ->latest()
                ->first();
        }

        if (!$setting) {
            return response()->json([
                'success' => true,
                'result' => null,
            ]);
        }

        return response()->json([
            'success' => true,
            'result' => [
                'id' => $setting->id,
                'title' => $setting->title,
                'description' => $setting->description,
                'media_url' => $setting->getMediaUrlForMobile(), // Используем метод для мобильного API
                'media_type' => $setting->getRealMediaType(), // Используем реальный тип на основе расширения
                'language' => $setting->language,
                'carousel' => $setting->carousel, // Добавляем карусель
            ],
        ]);
    }
}
