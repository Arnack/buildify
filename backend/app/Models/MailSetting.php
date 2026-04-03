<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class MailSetting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'description',
    ];

    /**
     * Получить значение настройки
     */
    public static function get(string $key, $default = null)
    {
        return Cache::remember("mail_setting_{$key}", 3600, function () use ($key, $default) {
            $setting = self::where('key', $key)->first();
            return $setting ? $setting->value : $default;
        });
    }

    /**
     * Установить значение настройки
     */
    public static function set(string $key, $value, ?string $description = null): self
    {
        $setting = self::updateOrCreate(
            ['key' => $key],
            [
                'value' => $value,
                'description' => $description,
            ]
        );

        // Очищаем кеш
        Cache::forget("mail_setting_{$key}");

        return $setting;
    }

    /**
     * Получить все настройки как массив
     */
    public static function getAll(): array
    {
        return Cache::remember('mail_settings_all', 3600, function () {
            return self::all()->pluck('value', 'key')->toArray();
        });
    }

    /**
     * Очистить весь кеш настроек
     */
    public static function clearCache(): void
    {
        $keys = self::all()->pluck('key');
        foreach ($keys as $key) {
            Cache::forget("mail_setting_{$key}");
        }
        Cache::forget('mail_settings_all');
    }

    /**
     * Получить настройки отправителя
     */
    public static function getFromAddress(): string
    {
        return self::get('from_address', config('mail.from.address'));
    }

    public static function getFromName(): string
    {
        return self::get('from_name', config('mail.from.name'));
    }

    public static function getSmtpHost(): string
    {
        return self::get('smtp_host', config('mail.mailers.smtp.host'));
    }

    public static function getSmtpPort(): int
    {
        return (int) self::get('smtp_port', config('mail.mailers.smtp.port'));
    }

    public static function getSmtpUsername(): string
    {
        return self::get('smtp_username', config('mail.mailers.smtp.username'));
    }

    public static function getSmtpPassword(): string
    {
        return self::get('smtp_password', config('mail.mailers.smtp.password'));
    }

    public static function getSmtpEncryption(): string
    {
        return self::get('smtp_encryption', config('mail.mailers.smtp.encryption'));
    }
}



