<?php

namespace App\Jobs;

use App\Services\ChatGPTDesignService;
use App\Models\DesignImageGeneration;
use App\Events\DesignImagesGeneratedEvent;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Exception;

class GenerateDesignImagesJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $timeout = 240; // 4 минуты на генерацию (оптимизировано)
    public $tries = 2; // Попытки повтора при ошибке

    protected string $designContent;
    protected string $description;
    protected array $roomType;
    protected array $style;
    protected int $imageCount;
    protected string $generationId;
    protected ?int $userId;
    protected ?string $initImagePath;
    protected int $imageIndex; // НОВОЕ: Индекс изображения для параллельной генерации

    /**
     * Create a new job instance.
     */
    public function __construct(
        string $designContent,
        string $description,
        array $roomType,
        array $style,
        int $imageCount,
        string $generationId,
        ?int $userId = null,
        ?string $initImagePath = null,
        int $imageIndex = 0 // НОВОЕ: Индекс изображения
    ) {
        $this->designContent = $designContent;
        $this->description = $description;
        $this->roomType = $roomType;
        $this->style = $style;
        $this->imageCount = $imageCount;
        $this->generationId = $generationId;
        $this->userId = $userId;
        $this->initImagePath = $initImagePath;
        $this->imageIndex = $imageIndex;
    }

    /**
     * Execute the job.
     * ОПТИМИЗИРОВАНО: Генерирует только 1 изображение и сразу отправляет уведомление
     */
    public function handle(ChatGPTDesignService $designService): void
    {
        try {
            Log::info('Starting design images generation job (parallel)', [
                'generation_id' => $this->generationId,
                'user_id' => $this->userId,
                'image_index' => $this->imageIndex,
                'image_count' => $this->imageCount
            ]);

            // Обновляем статус на "в процессе" (первый Job)
            DesignImageGeneration::where('generation_id', $this->generationId)
                ->where('status', 'pending')
                ->update([
                    'status' => 'processing',
                    'started_at' => now()
                ]);

            // Генерируем ОДНО изображение
            $images = $designService->generateDesignImages(
                $this->designContent,
                $this->description,
                $this->roomType,
                $this->style,
                $this->imageCount, // Передаем 1, но generateDesignImages использует samples из параметров
                $this->initImagePath
            );

            if (empty($images)) {
                throw new Exception('Failed to generate image');
            }

            // Получаем текущую запись генерации
            $generation = DesignImageGeneration::where('generation_id', $this->generationId)->first();
            
            if (!$generation) {
                throw new Exception('Generation record not found');
            }

            // Добавляем новое изображение к существующим (атомарно)
            // $generation->images уже автоматически кастится в array через модель
            $existingImages = $generation->images ?: [];
            $allImages = array_merge($existingImages, $images);
            
            // Увеличиваем счетчик сгенерированных изображений
            $imagesGenerated = count($allImages);
            $totalImages = $generation->image_count;
            
            // Обновляем запись
            DesignImageGeneration::where('generation_id', $this->generationId)
                ->update([
                    'images' => json_encode($allImages),
                    'images_generated' => $imagesGenerated,
                    'status' => $imagesGenerated >= $totalImages ? 'completed' : 'processing',
                    'completed_at' => $imagesGenerated >= $totalImages ? now() : null
                ]);

            Log::info('Design image generated (progressive)', [
                'generation_id' => $this->generationId,
                'image_index' => $this->imageIndex,
                'images_generated' => $imagesGenerated,
                'total_images' => $totalImages,
                'is_complete' => $imagesGenerated >= $totalImages
            ]);

            // PROGRESSIVE LOADING: Отправляем WebSocket уведомление сразу после генерации каждого изображения
            if ($this->userId) {
                event(new DesignImagesGeneratedEvent(
                    $this->userId,
                    $this->generationId,
                    $allImages, // Отправляем все изображения (включая новое)
                    null,
                    $imagesGenerated >= $totalImages // Флаг завершения
                ));
            }

        } catch (Exception $e) {
            Log::error('Design images generation failed (parallel)', [
                'generation_id' => $this->generationId,
                'image_index' => $this->imageIndex,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Обновляем статус на "ошибка"
            DesignImageGeneration::where('generation_id', $this->generationId)
                ->update([
                    'status' => 'failed',
                    'error_message' => $e->getMessage(),
                    'completed_at' => now()
                ]);

            // Перебрасываем исключение для повторной попытки
            throw $e;
        }
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        Log::error('Design images generation job failed permanently', [
            'generation_id' => $this->generationId,
            'error' => $exception->getMessage()
        ]);

        // Обновляем статус на "ошибка" окончательно
        DesignImageGeneration::where('generation_id', $this->generationId)
            ->update([
                'status' => 'failed',
                'error_message' => $exception->getMessage(),
                'completed_at' => now()
            ]);

        // Отправляем WebSocket уведомление об ошибке
        if ($this->userId) {
            event(new DesignImagesGeneratedEvent(
                $this->userId,
                $this->generationId,
                [],
                'Ошибка при генерации изображений: ' . $exception->getMessage()
            ));
        }
    }
}
