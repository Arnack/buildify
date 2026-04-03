<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Orchid\Attachment\Attachable;
use Orchid\Filters\Filterable;
use Orchid\Screen\AsSource;

class WelcomeScreenSetting extends Model
{
    use AsSource, Filterable, Attachable;

    protected $table = 'welcome_screen_settings';

    protected $fillable = [
        'title',
        'description',
        'carousel',
        'media_id',
        'media_type',
        'language',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'carousel' => 'array',
    ];

    // Добавляем media_url в $appends, чтобы аксессор всегда включался в JSON/Array
    protected $appends = ['media_url'];

    public function media(): BelongsTo
    {
        return $this->belongsTo(File::class, 'media_id', 'id');
    }
    
    public function attachment(): BelongsTo
    {
        return $this->belongsTo(\Orchid\Attachment\Models\Attachment::class, 'media_id', 'id');
    }

    /**
     * Получить URL медиа для админки (без замены localhost)
     */
    public function getMediaUrlAttribute(): ?string
    {
        return $this->getMediaUrl(false);
    }

    /**
     * Получить URL медиа для мобильного приложения (с заменой localhost на 10.0.2.2)
     */
    public function getMediaUrlForMobile(): ?string
    {
        return $this->getMediaUrl(true);
    }

    /**
     * Базовый метод для получения URL медиа
     * 
     * @param bool $forMobile Если true, заменяет localhost на 10.0.2.2 для Android эмулятора
     * @return string|null
     */
    private function getMediaUrl(bool $forMobile = false): ?string
    {
        // Сначала пробуем получить attachment (Orchid)
        if ($this->attachment) {
            $url = $this->attachment->url();
            
            // Если URL уже полный (начинается с http), возвращаем как есть
            if (str_starts_with($url, 'http')) {
                return $forMobile ? $this->replaceLocalhostForMobile($url) : $url;
            }
            
            // Формируем полный URL
            $baseUrl = config('app.url');
            $fullUrl = $baseUrl . $url;
            
            return $forMobile ? $this->replaceLocalhostForMobile($fullUrl) : $fullUrl;
        }
        
        // Fallback на File модель (для совместимости со старыми записями)
        if ($this->media) {
            $url = $this->media->url;
            
            if (str_starts_with($url, 'http')) {
                return $forMobile ? $this->replaceLocalhostForMobile($url) : $url;
            }
            
            $baseUrl = config('app.url');
            if (!str_starts_with($url, '/storage')) {
                $url = '/storage/' . ltrim($url, '/');
            }
            
            $fullUrl = $baseUrl . $url;
            return $forMobile ? $this->replaceLocalhostForMobile($fullUrl) : $fullUrl;
        }
        
        return null;
    }

    /**
     * Заменить localhost на 10.0.2.2 для Android эмулятора
     */
    private function replaceLocalhostForMobile(string $url): string
    {
        return str_replace(['localhost:3000', 'localhost'], ['10.0.2.2:3000', '10.0.2.2'], $url);
    }

    /**
     * Получить реальный тип медиа на основе расширения файла
     * GIF всегда отображается как image, даже если в базе стоит video
     * 
     * @return string 'image' или 'video'
     */
    public function getRealMediaType(): string
    {
        $url = $this->media_url;
        
        if (!$url) {
            return $this->media_type ?? 'image';
        }
        
        // Получаем расширение файла
        $extension = strtolower(pathinfo(parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION));
        
        // GIF всегда отображается как изображение
        if ($extension === 'gif') {
            return 'image';
        }
        
        // Видео форматы
        $videoExtensions = ['mp4', 'mov', 'avi', 'webm', 'mkv', 'm4v'];
        if (in_array($extension, $videoExtensions)) {
            return 'video';
        }
        
        // Изображения
        $imageExtensions = ['jpg', 'jpeg', 'png', 'bmp', 'webp', 'svg'];
        if (in_array($extension, $imageExtensions)) {
            return 'image';
        }
        
        // Если не удалось определить по расширению, используем значение из базы
        return $this->media_type ?? 'image';
    }
}
