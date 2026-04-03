<?php

namespace App\Services;

use App\Jobs\GenerateDesignImagesJob;
use App\Models\DesignImageGeneration;
use OpenAI\Laravel\Facades\OpenAI;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Exception;

class ChatGPTDesignService
{
    /**
     * Генерация дизайна интерьера с использованием ChatGPT
     */
    public function generateInteriorDesign(string $description, array $roomType = [], array $style = [], ?array $budget = null, array $photos = [], ?int $userId = null): array
    {
        try {
            // Определяем, нужно ли использовать Vision модель
            $hasPhotos = !empty($photos);
            // Используем полноценную модель для высокого качества
            $model = $hasPhotos ? 'gpt-4o' : 'gpt-4o'; // Поддерживает и текст, и изображения
            
            // ОПТИМИЗАЦИЯ: Кеширование для похожих запросов (без фото)
            $cacheKey = null;
            if (!$hasPhotos) {
                $cacheKey = 'design_' . md5($description . serialize($roomType) . serialize($style) . serialize($budget));
                $cachedDesign = Cache::get($cacheKey);
                
                if ($cachedDesign) {
                    Log::info('Using cached design', ['cache_key' => $cacheKey]);
                    
                    // Запускаем асинхронную генерацию изображений
                    $generationId = null;
                    if ($userId) {
                        $generationId = $this->startAsyncImageGeneration(
                            $cachedDesign['raw_response'],
                            $description,
                            $roomType,
                            $style,
                            2,
                            $userId,
                            null
                        );
                    }
                    
                    return [
                        'success' => true,
                        'design' => $cachedDesign['design'],
                        'raw_response' => $cachedDesign['raw_response'],
                        'tokens_used' => 0, // Кешированные данные
                        'images' => [],
                        'generation_id' => $generationId,
                        'cached' => true
                    ];
                }
            }
            
            $messages = $this->buildDesignMessages($description, $roomType, $style, $budget, $photos);
            
            Log::info('ChatGPT Design Generation Request', [
                'model' => $model,
                'has_photos' => $hasPhotos,
                'photos_count' => count($photos),
                'description' => $description,
                'room_type' => $roomType,
                'style' => $style,
                'budget' => $budget,
                'cached' => false
            ]);

            $requestParams = [
                'model' => $model,
                'messages' => $messages,
                'max_tokens' => 3500,  // Увеличено для полного детального ответа со всеми секциями
                'temperature' => 0.7,
            ];

            $response = OpenAI::chat()->create($requestParams);

            $designContent = $response->choices[0]->message->content;
            
            // Детальное логирование для отладки
            Log::info('ChatGPT Design Generation Response', [
                'response' => $designContent,
                'tokens_used' => $response->usage->totalTokens ?? 0,
                'finish_reason' => $response->choices[0]->finishReason ?? 'unknown',
                'model_used' => $response->model ?? 'unknown',
                'response_length' => strlen($designContent)
            ]);
            
            // Проверяем на content policy rejection
            if (strlen($designContent) < 100 && (
                str_contains(strtolower($designContent), 'unable to assist') ||
                str_contains(strtolower($designContent), 'cannot help') ||
                str_contains(strtolower($designContent), 'sorry')
            )) {
                Log::warning('⚠️ ChatGPT potentially rejected request due to content policy', [
                    'response' => $designContent,
                    'description_length' => strlen($description),
                    'has_photos' => $hasPhotos,
                    'prompt_length' => strlen($messages[count($messages)-1]['content'][0]['text'] ?? '')
                ]);
            }

            // Запускаем асинхронную генерацию изображений
            $generationId = null;
            if ($userId) {
                $initImagePath = $this->getInitImagePathFromPhotos($photos);
                $generationId = $this->startAsyncImageGeneration(
                    $designContent, 
                    $description, 
                    $roomType, 
                    $style, 
                    2,
                    $userId,
                    $initImagePath
                );
                Log::info('Started async image generation', [
                    'generation_id' => $generationId,
                    'has_init_image' => $initImagePath !== null
                ]);
            }

            $parsedDesign = $this->parseDesignResponse($designContent);
            
            // ОПТИМИЗАЦИЯ: Сохраняем в кеш (только для запросов без фото)
            if ($cacheKey && !$hasPhotos) {
                $cacheData = [
                    'design' => $parsedDesign,
                    'raw_response' => $designContent
                ];
                Cache::put($cacheKey, $cacheData, 3600); // Кеш на 1 час
                Log::info('Design cached', ['cache_key' => $cacheKey]);
            }

            return [
                'success' => true,
                'design' => $parsedDesign,
                'raw_response' => $designContent,
                'tokens_used' => $response->usage->totalTokens ?? 0,
                'images' => [], // Изображения будут готовы через Queue
                'generation_id' => $generationId,
                'cached' => false
            ];

        } catch (Exception $e) {
            Log::error('ChatGPT Design Generation Error', [
                'error' => $e->getMessage(),
                'description' => $description
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage(),
                'design' => null
            ];
        }
    }

    /**
     * Построение сообщений для GPT-4 с поддержкой изображений
     */
    private function buildDesignMessages(string $description, array $roomType, array $style, ?array $budget, array $photos = []): array
    {
        $hasPhotos = !empty($photos);
        
        $messages = [
            [
                'role' => 'system',
                'content' => 'You are a professional interior designer with expertise in Dubai and UAE market. ' .
                'IMPORTANT: You MUST recommend REAL, EXISTING furniture products available in Dubai/UAE from actual stores (IKEA, Home Centre, The One, Pottery Barn, West Elm, etc.). ' .
                'Include specific product names, brands, stores, and approximate AED prices. ' .
                'You will also generate a detailed prompt for Stable Diffusion image generation. ' .
                'Provide detailed, practical design recommendations with specific product suggestions, color schemes, and layout ideas. ' .
                'Always consider the local climate, culture, and available materials in UAE.' . 
                ($hasPhotos ? ' CRITICAL: When photos are provided, you MUST analyze the exact room architecture and preserve it in your design recommendations. The design should be specifically for THIS room, not a generic space.' : '')
            ]
        ];

        // Строим текстовую часть промпта
        $textPrompt = $this->buildTextPrompt($description, $roomType, $style, $budget, $hasPhotos);

        if (!empty($photos)) {
            // Для GPT-4 Vision - комбинируем текст и изображения
            $content = [
                [
                    'type' => 'text',
                    'text' => $textPrompt
                ]
            ];

            // Добавляем изображения
            $photosProcessed = 0;
            foreach ($photos as $photo) {
                try {
                    // Оптимизация: сжимаем изображение перед отправкой
                    $optimizedImageData = $this->optimizeImageForVision($photo['path'], $photo['mime']);
                    
                    // Всегда используем image/jpeg после оптимизации (конвертируем AVIF/WebP/etc)
                    $finalMimeType = 'image/jpeg';
                    
                    $content[] = [
                        'type' => 'image_url',
                        'image_url' => [
                            'url' => "data:{$finalMimeType};base64,{$optimizedImageData}",
                            'detail' => 'high' // Высокое качество анализа фото
                        ]
                    ];
                    
                    $photosProcessed++;
                    
                    Log::info('Photo processed for GPT-4 Vision', [
                        'photo_name' => $photo['name'] ?? 'unknown',
                        'original_mime' => $photo['mime'],
                        'final_mime_type' => $finalMimeType,
                        'base64_length' => strlen($optimizedImageData),
                        'detail_level' => 'high'
                    ]);
                } catch (Exception $e) {
                    Log::warning('Skipping photo - conversion failed (install Imagick for AVIF support)', [
                        'photo' => $photo['name'] ?? 'unknown',
                        'error' => $e->getMessage()
                    ]);
                }
            }
            
            // Если ни одно фото не обработалось, работаем без фото
            if ($photosProcessed === 0 && !empty($photos)) {
                Log::warning('No photos could be processed - generating design without photos', [
                    'photos_uploaded' => count($photos),
                    'reason' => 'Imagick not installed for AVIF/HEIC conversion'
                ]);
                // Переключаемся на обычный режим без фото
                $hasPhotos = false;
                $messages[] = [
                    'role' => 'user',
                    'content' => $textPrompt
                ];
                return $messages; // Возвращаем досрочно
            }

            $messages[] = [
                'role' => 'user',
                'content' => $content
            ];
        } else {
            // Для обычного GPT-4 - только текст
            $messages[] = [
                'role' => 'user',
                'content' => $textPrompt
            ];
        }

        return $messages;
    }

    /**
     * Построение текстовой части промпта для генерации дизайна
     */
    private function buildTextPrompt(string $description, array $roomType, array $style, ?array $budget, bool $hasPhotos = false): string
    {
        $prompt = "Create a detailed interior design plan for a space in Dubai, UAE.\n\n";
        
        $prompt .= "**Project Description:**\n{$description}\n\n";
        
        if ($hasPhotos) {
            $prompt .= "**PHOTOS PROVIDED:**\n\n";
            $prompt .= "The user has uploaded photos of their actual room. Please analyze the photos and provide a design specifically for this exact space.\n\n";
            $prompt .= "**Photo Analysis - Please identify:**\n";
            $prompt .= "- Current room layout, dimensions, and architectural features\n";
            $prompt .= "- Windows: exact location on which wall, approximate size\n";
            $prompt .= "- Doors: location, which wall, entrance or interior\n";
            $prompt .= "- Ceiling height and type (flat, coffered, vaulted, etc.)\n";
            $prompt .= "- Flooring type visible in photo\n";
            $prompt .= "- Natural light sources and lighting conditions\n";
            $prompt .= "- Structural elements (columns, beams, alcoves, niches, built-ins)\n";
            $prompt .= "- Current color scheme, materials, and finishes\n";
            $prompt .= "- Room shape and proportions (rectangular, L-shaped, square, irregular)\n";
            $prompt .= "- Viewing angle of the photo\n\n";
            
            $prompt .= "**Important: Room Architecture Section**\n\n";
            $prompt .= "Please create a section called 'Room Architecture' as the first section of your response.\n";
            $prompt .= "This section should contain a detailed description of the exact room you see in the photos:\n\n";
            $prompt .= "Room Architecture format:\n";
            $prompt .= "- Exact room shape (e.g., rectangular 4m×5m, L-shaped, square 3m×3m)\n";
            $prompt .= "- Window(s) location (e.g., large window 2.5m wide on left wall)\n";
            $prompt .= "- Door(s) location (e.g., entrance door in center of back wall)\n";
            $prompt .= "- Ceiling (e.g., height ~3m, flat white ceiling)\n";
            $prompt .= "- Flooring (e.g., light wood parquet, marble tiles)\n";
            $prompt .= "- Built-in features (e.g., wall niche, built-in shelves)\n";
            $prompt .= "- Wall surfaces (e.g., painted white, wallpaper)\n";
            $prompt .= "- Photo perspective (e.g., shot from corner showing 2 walls)\n\n";
            
            $prompt .= "**Design Approach:**\n";
            $prompt .= "- Preserve the exact room geometry, window locations, door locations, and structural elements\n";
            $prompt .= "- Modify colors, materials, furniture, and decor according to user's style preference\n";
            $prompt .= "- Reference specific elements you see in the photos\n\n";
        }
        
        if (!empty($roomType)) {
            $prompt .= "**Room Type:** " . implode(', ', $roomType) . "\n\n";
        }
        
        if (!empty($style)) {
            $prompt .= "**Preferred Style:** " . implode(', ', $style) . "\n\n";
        }
        
        if ($budget) {
            if (isset($budget['max']) && $budget['max'] !== null) {
                $prompt .= "**Budget Range:** {$budget['min']} - {$budget['max']} AED\n\n";
            } else {
                $prompt .= "**Budget Range:** {$budget['min']}+ AED (no upper limit)\n\n";
            }
        }

        $prompt .= "**Required Output Format:**\n";
        if ($hasPhotos) {
            $prompt .= "1. **Room Architecture**: MANDATORY detailed description of the exact room from photos (shape, windows location/size, doors location, ceiling, floor, built-ins, viewing angle)\n";
            $prompt .= "2. **Color Scheme**: Specific colors with hex codes (e.g., #F5F5DC for beige walls)\n";
            $prompt .= "3. **Layout Suggestions**: Detailed furniture placement and space planning\n";
            $prompt .= "4. **Material Recommendations**: Specific flooring, wall finishes, textures (available in UAE)\n";
            $prompt .= "5. **Furniture List**: REAL EXISTING products (e.g., 'IKEA KIVIK 3-seat sofa in Hillared beige, ~3,500 AED', 'Home Centre Oslo Coffee Table oak finish, ~1,200 AED'). Include brand, model, store, color/material, approximate price.\n";
            $prompt .= "6. **Lighting Plan**: Specific lighting types, fixtures, and placement\n";
            $prompt .= "7. **Decor Elements**: Specific accessories, artwork, plants with placement details\n";
            $prompt .= "8. **Shopping List**: Exact REAL items with Dubai/UAE store locations and prices (IKEA, Home Centre, The One, etc.)\n";
            $prompt .= "9. **Estimated Total Cost**: Provide TOTAL project cost range in AED (sum of all furniture, materials, installation). Format: 'Estimated Total Cost: XX,XXX - XX,XXX AED'. Make sure this reflects the specified budget range.\n";
            $prompt .= "10. **Timeline**: Realistic implementation phases\n";
            $prompt .= "11. **Stable Diffusion Prompt**: A single, detailed English prompt for Stable Diffusion image-to-image generation. Must preserve room architecture, include style, colors, materials, specific furniture descriptions, and lighting. Example: 'A modern Scandinavian living room with the exact layout from the photo: large window on left wall, entrance door centered on back wall. Light oak flooring, white walls with beige accent wall. IKEA KIVIK beige sofa against right wall, Oslo oak coffee table in center, modern pendant lighting. Soft natural daylight from left window, photorealistic interior photography style.'\n\n";
        } else {
            $prompt .= "1. **Color Scheme**: Specific colors with hex codes (e.g., #F5F5DC for beige walls)\n";
            $prompt .= "2. **Layout Suggestions**: Detailed furniture placement and space planning\n";
            $prompt .= "3. **Material Recommendations**: Specific flooring, wall finishes, textures (available in UAE)\n";
            $prompt .= "4. **Furniture List**: REAL EXISTING products with brand, model, store, approximate AED price\n";
            $prompt .= "5. **Lighting Plan**: Specific lighting types, fixtures, and placement\n";
            $prompt .= "6. **Decor Elements**: Specific accessories, artwork, plants with placement details\n";
            $prompt .= "7. **Shopping List**: Exact REAL items with Dubai/UAE store locations and prices\n";
            $prompt .= "8. **Estimated Total Cost**: Provide TOTAL project cost range in AED (sum of all furniture, materials, installation). Format: 'Estimated Total Cost: XX,XXX - XX,XXX AED'. Make sure this reflects the specified budget range.\n";
            $prompt .= "9. **Timeline**: Realistic implementation phases\n";
            $prompt .= "10. **Stable Diffusion Prompt**: A detailed English prompt for Stable Diffusion text-to-image generation with style, room type, colors, materials, furniture, and lighting.\n\n";
        }
        
        if ($hasPhotos) {
            $prompt .= "**Note:** Please ensure the Room Architecture section is detailed and accurate based on the photos. All recommendations should work within this specific room's layout. Reference specific elements like 'the window on the left wall' or 'the entrance door on the back wall'.\n\n";
        }
        
        $prompt .= "Consider Dubai's climate, local suppliers, cultural preferences, and provide practical, achievable recommendations with specific details for visualization.";

        return $prompt;
    }

    /**
     * Парсинг ответа от ChatGPT в структурированный формат
     */
    private function parseDesignResponse(string $response): array
    {
        $sections = [];
        
        // Разбиваем ответ на секции
        $lines = explode("\n", $response);
        $currentSection = null;
        $currentContent = [];

        foreach ($lines as $line) {
            $line = trim($line);
            
            // Проверяем разные форматы заголовков секций:
            // ### Title
            // **Title**
            // **Title**:
            if (preg_match('/^###\s*(.+)$/', $line, $matches) || 
                preg_match('/^\*\*(.+?)\*\*:?$/', $line, $matches)) {
                // Сохраняем предыдущую секцию
                if ($currentSection && !empty($currentContent)) {
                    $sections[$currentSection] = trim(implode("\n", $currentContent));
                }
                
                // Начинаем новую секцию
                $sectionTitle = trim($matches[1]);
                $currentSection = strtolower(str_replace(' ', '_', $sectionTitle));
                $currentContent = [];
            } elseif ($currentSection && !empty($line)) {
                // Пропускаем строки, которые являются разделителями
                if ($line !== '---' && !preg_match('/^[\-=]{3,}$/', $line)) {
                    $currentContent[] = $line;
                }
            }
        }
        
        // Добавляем последнюю секцию
        if ($currentSection && !empty($currentContent)) {
            $sections[$currentSection] = trim(implode("\n", $currentContent));
        }

        return [
            'sections' => $sections,
            'summary' => $this->extractSummary($response),
            'shopping_list' => $this->extractShoppingList($response),
            'estimated_cost' => $this->extractEstimatedCost($response)
        ];
    }

    /**
     * Извлечение краткого резюме
     */
    private function extractSummary(string $response): string
    {
        $lines = explode("\n", $response);
        $summary = [];
        
        foreach (array_slice($lines, 0, 3) as $line) {
            $line = trim($line);
            if (!empty($line) && !preg_match('/^\*\*/', $line)) {
                $summary[] = $line;
            }
        }
        
        return implode(" ", $summary);
    }

    /**
     * Извлечение списка покупок
     */
    private function extractShoppingList(string $response): array
    {
        $items = [];
        $lines = explode("\n", $response);
        $inShoppingSection = false;
        
        foreach ($lines as $line) {
            $line = trim($line);
            
            if (preg_match('/shopping.*list/i', $line)) {
                $inShoppingSection = true;
                continue;
            }
            
            if ($inShoppingSection && preg_match('/^\*\*(.+?)\*\*/', $line)) {
                $inShoppingSection = false;
            }
            
            if ($inShoppingSection && preg_match('/^[\d\-\*\+]/', $line)) {
                // Извлекаем цену из строки
                preg_match('/(\d+(?:,\d+)*)\s*AED/i', $line, $priceMatch);
                $price = $priceMatch ? (int)str_replace(',', '', $priceMatch[1]) : null;
                
                $items[] = [
                    'item' => preg_replace('/^[\d\-\*\+\s]*/', '', $line),
                    'estimated_price' => $price
                ];
            }
        }
        
        return $items;
    }

    /**
     * Извлечение общей стоимости
     */
    private function extractEstimatedCost(string $response): ?array
    {
        // Сначала ищем секцию "Estimated Total Cost"
        if (preg_match('/\*\*Estimated\s+Total\s+Cost\*\*:?\s*(\d+(?:,\d+)*)\s*-\s*(\d+(?:,\d+)*)\s*AED/i', $response, $matches)) {
            return [
                'min' => (int)str_replace(',', '', $matches[1]),
                'max' => (int)str_replace(',', '', $matches[2]),
                'currency' => 'AED'
            ];
        }
        
        // Fallback: ищем секцию "Total Cost" или "Overall Cost"
        if (preg_match('/\*\*(?:Total|Overall)\s+Cost\*\*:?\s*(\d+(?:,\d+)*)\s*(?:-\s*(\d+(?:,\d+)*))?\s*AED/i', $response, $matches)) {
            $min = (int)str_replace(',', '', $matches[1]);
            $max = isset($matches[2]) ? (int)str_replace(',', '', $matches[2]) : $min * 1.3;
            
            return [
                'min' => $min,
                'max' => $max,
                'currency' => 'AED'
            ];
        }
        
        // Если не нашли специальную секцию, возвращаем null
        // (лучше не показывать неточную информацию)
        return null;
    }

    /**
     * Генерация вариаций дизайна
     */
    public function generateDesignVariations(string $originalDesign, int $count = 3): array
    {
        try {
            $variations = [];
            
            for ($i = 0; $i < $count; $i++) {
                $prompt = "Based on this interior design concept, create a variation with different approach:\n\n{$originalDesign}\n\nProvide a fresh take with different color scheme, furniture choices, or layout while maintaining the same room type and general style direction.";
                
                $response = OpenAI::chat()->create([
                    'model' => 'gpt-4',
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'You are a creative interior designer. Provide alternative design solutions that are practical and achievable in Dubai, UAE.'
                        ],
                        [
                            'role' => 'user',
                            'content' => $prompt
                        ]
                    ],
                    'max_tokens' => 1500,
                    'temperature' => 0.8,
                ]);

                $variations[] = [
                    'variation_number' => $i + 1,
                    'design' => $this->parseDesignResponse($response->choices[0]->message->content),
                    'raw_response' => $response->choices[0]->message->content
                ];
            }

            return [
                'success' => true,
                'variations' => $variations
            ];

        } catch (Exception $e) {
            Log::error('ChatGPT Design Variations Error', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'error' => $e->getMessage(),
                'variations' => []
            ];
        }
    }

    /**
     * Получение пути к init_image из массива фотографий
     */
    private function getInitImagePathFromPhotos(array $photos): ?string
    {
        if (empty($photos)) {
            return null;
        }
        
        // Берём первое фото как init_image для Stable Diffusion
        $firstPhoto = $photos[0];
        
        if (isset($firstPhoto['path']) && file_exists($firstPhoto['path'])) {
            Log::info('Init image found for Stable Diffusion', [
                'path' => $firstPhoto['path'],
                'name' => $firstPhoto['name'] ?? 'unknown'
            ]);
            return $firstPhoto['path'];
        }
        
        Log::warning('Init image path not found or file does not exist', [
            'photo_data' => $firstPhoto
        ]);
        
        return null;
    }

    /**
     * Запуск асинхронной генерации изображений
     * ОПТИМИЗИРОВАНО: Запускаем несколько Job'ов параллельно для ускорения
     */
    private function startAsyncImageGeneration(
        string $designContent, 
        string $description, 
        array $roomType, 
        array $style, 
        int $imageCount, 
        int $userId,
        ?string $initImagePath = null
    ): string {
        $generationId = Str::uuid()->toString();
        
        // Сохраняем запись о задаче генерации
        DesignImageGeneration::create([
            'generation_id' => $generationId,
            'user_id' => $userId,
            'design_content' => $designContent,
            'description' => $description,
            'room_type' => $roomType,
            'style' => $style,
            'image_count' => $imageCount,
            'init_image_path' => $initImagePath,
            'images_generated' => 0, // Счетчик готовых изображений
            'status' => DesignImageGeneration::STATUS_PENDING
        ]);
        
        // НОВОЕ: Запускаем несколько Job'ов параллельно для ускорения
        // Каждый Job генерирует 1 изображение независимо
        for ($i = 0; $i < $imageCount; $i++) {
            GenerateDesignImagesJob::dispatch(
                $designContent,
                $description,
                $roomType,
                $style,
                1, // Каждый Job генерирует только 1 изображение
                $generationId,
                $userId,
                $initImagePath,
                $i // Индекс изображения для уникальности
            )->onQueue('design-images'); // Отдельная очередь для параллелизма
        }
        
        Log::info('Async image generation started (parallel jobs)', [
            'generation_id' => $generationId,
            'user_id' => $userId,
            'jobs_count' => $imageCount
        ]);
        
        return $generationId;
    }

    /**
     * Генерация изображений дизайна с помощью Stable Diffusion (публичный метод для Job)
     */
    public function generateDesignImages(string $designContent, string $description, array $roomType, array $style, int $imageCount = 2, ?string $initImagePath = null): array
    {
        try {
            // Извлекаем Stable Diffusion промпт из дизайна
            $imagePrompt = $this->extractStableDiffusionPrompt($designContent);
            
            // Если не удалось извлечь SD промпт, строим вручную
            if (!$imagePrompt) {
                $imagePrompt = $this->buildImagePrompt($designContent, $description, $roomType, $style);
            }
            
            // Если есть init_image, используем Stable Diffusion img2img
            if ($initImagePath && file_exists($initImagePath)) {
                Log::info('Stable Diffusion image-to-image generation request', [
                    'prompt' => substr($imagePrompt, 0, 200) . '...',
                    'image_count' => $imageCount,
                    'init_image_path' => $initImagePath
                ]);
                
                return $this->generateStableDiffusionImages($imagePrompt, $initImagePath, $imageCount);
            }
            
            // Если нет init_image, возвращаем пустой массив или можно добавить text-to-image
            Log::warning('No init_image provided for Stable Diffusion generation');
            return [];

        } catch (Exception $e) {
            Log::error('Image Generation Error', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return [];
        }
    }

    /**
     * Построение промпта для генерации изображений на основе детального дизайна
     */
    private function buildImagePrompt(string $designContent, string $description, array $roomType, array $style): string
    {
        // Извлекаем ключевые детали из сгенерированного дизайна
        $roomArchitecture = $this->extractRoomArchitecture($designContent);
        $colorScheme = $this->extractColorScheme($designContent);
        $materials = $this->extractMaterials($designContent);
        $furniture = $this->extractFurniture($designContent);
        $lighting = $this->extractLighting($designContent);
        
        $roomTypeStr = !empty($roomType) ? implode(', ', $roomType) : 'interior space';
        $styleStr = !empty($style) ? implode(' and ', $style) : 'modern';
        
        $prompt = "A photorealistic {$styleStr} {$roomTypeStr} interior design in Dubai, UAE. ";
        
        // КРИТИЧНО: Добавляем архитектуру помещения ИЗ ФОТО (если есть)
        if ($roomArchitecture) {
            Log::info('🎯 Building DALL-E prompt WITH room architecture from photo', [
                'has_architecture' => true,
                'architecture_length' => strlen($roomArchitecture)
            ]);
            $prompt .= "EXACT room architecture from uploaded photo: {$roomArchitecture}. ";
            $prompt .= "IMPORTANT: Preserve the exact room layout, window positions, door locations, and architectural features as described. ";
        } else {
            Log::warning('⚠️ Building DALL-E prompt WITHOUT room architecture - will generate generic room', [
                'has_architecture' => false
            ]);
        }
        
        // Добавляем конкретные цвета
        if ($colorScheme) {
            $prompt .= "Color palette: {$colorScheme}. ";
        }
        
        // Добавляем материалы
        if ($materials) {
            $prompt .= "Materials and finishes: {$materials}. ";
        }
        
        // Добавляем мебель
        if ($furniture) {
            $prompt .= "Furniture: {$furniture}. ";
        }
        
        // Добавляем освещение
        if ($lighting) {
            $prompt .= "Lighting: {$lighting}. ";
        }
        
        $prompt .= "High-quality architectural visualization with professional lighting. ";
        $prompt .= "Clean, elegant space with attention to detail. ";
        $prompt .= "Photorealistic rendering, interior design photography style. ";
        
        if ($roomArchitecture) {
            $prompt .= "Maintain the same room geometry, window placement, and architectural layout as described. ";
        }
        
        $prompt .= "Luxurious finishes suitable for Dubai market.";

        Log::info('📸 Final DALL-E prompt generated', [
            'prompt_length' => strlen($prompt),
            'has_room_architecture' => !is_null($roomArchitecture),
            'prompt_preview' => substr($prompt, 0, 300) . '...'
        ]);

        return $prompt;
    }

    /**
     * Извлечение архитектуры помещения из дизайна (КРИТИЧНО для точной визуализации)
     */
    private function extractRoomArchitecture(string $designContent): ?string
    {
        // Поиск секции Room Architecture
        if (preg_match('/\*\*Room\s+Architecture\*\*:?\s*([^*]+?)(?=\*\*|$)/is', $designContent, $matches)) {
            $architectureText = trim($matches[1]);
            // Очищаем от лишних переносов строк, но сохраняем структуру
            $architectureText = preg_replace('/\n+/', ' ', $architectureText);
            // Ограничиваем длину для промпта DALL-E (максимум 400 символов для точности)
            $architectureText = substr($architectureText, 0, 400);
            
            Log::info('✅ Extracted Room Architecture for DALL-E', [
                'architecture' => $architectureText,
                'length' => strlen($architectureText),
                'found_from_photos' => true
            ]);
            
            return $architectureText;
        }
        
        Log::warning('⚠️ Room Architecture section not found in design content - DALL-E will generate generic room', [
            'design_preview' => substr($designContent, 0, 200)
        ]);
        return null;
    }

    /**
     * Извлечение цветовой схемы из дизайна
     */
    private function extractColorScheme(string $designContent): ?string
    {
        // Поиск секции с цветовой схемой
        if (preg_match('/\*\*Color\s+Scheme\*\*:?\s*([^*]+?)(?=\*\*|$)/is', $designContent, $matches)) {
            $colorText = trim($matches[1]);
            // Очищаем от лишних символов и оставляем только основные цвета
            $colorText = preg_replace('/\n+/', ' ', $colorText);
            $colorText = substr($colorText, 0, 200); // Ограничиваем длину
            return $colorText;
        }
        return null;
    }

    /**
     * Извлечение материалов из дизайна
     */
    private function extractMaterials(string $designContent): ?string
    {
        if (preg_match('/\*\*Material[s]?\s+Recommendation[s]?\*\*:?\s*([^*]+?)(?=\*\*|$)/is', $designContent, $matches)) {
            $materialText = trim($matches[1]);
            $materialText = preg_replace('/\n+/', ' ', $materialText);
            $materialText = substr($materialText, 0, 200);
            return $materialText;
        }
        return null;
    }

    /**
     * Извлечение мебели из дизайна
     */
    private function extractFurniture(string $designContent): ?string
    {
        if (preg_match('/\*\*Furniture\s+List\*\*:?\s*([^*]+?)(?=\*\*|$)/is', $designContent, $matches)) {
            $furnitureText = trim($matches[1]);
            $furnitureText = preg_replace('/\n+/', ' ', $furnitureText);
            $furnitureText = substr($furnitureText, 0, 200);
            return $furnitureText;
        }
        return null;
    }

    /**
     * Извлечение освещения из дизайна
     */
    private function extractLighting(string $designContent): ?string
    {
        if (preg_match('/\*\*Lighting\s+Plan\*\*:?\s*([^*]+?)(?=\*\*|$)/is', $designContent, $matches)) {
            $lightingText = trim($matches[1]);
            $lightingText = preg_replace('/\n+/', ' ', $lightingText);
            $lightingText = substr($lightingText, 0, 200);
            return $lightingText;
        }
        return null;
    }

    /**
     * Оптимизация изображения для GPT-4 Vision
     */
    private function optimizeImageForVision(string $imagePath, string $mimeType): string
    {
        try {
            $imageData = file_get_contents($imagePath);
            
            // Определяем формат изображения по расширению файла (более надежно)
            $extension = strtolower(pathinfo($imagePath, PATHINFO_EXTENSION));
            
            // Конвертируем AVIF/HEIC/WebP в JPEG для совместимости с OpenAI
            if (in_array($extension, ['avif', 'heic', 'heif', 'webp'])) {
                Log::info('Converting unsupported image format to JPEG', [
                    'original_format' => $extension,
                    'path' => $imagePath
                ]);
                
                // Используем Imagick если доступен (лучше поддерживает AVIF)
                if (extension_loaded('imagick')) {
                    try {
                        $imagick = new \Imagick($imagePath);
                        $imagick->setImageFormat('jpeg');
                        $imagick->setImageCompressionQuality(85);
                        $imageData = $imagick->getImageBlob();
                        $imagick->clear();
                        $mimeType = 'image/jpeg';
                        Log::info('Image converted using Imagick');
                    } catch (Exception $e) {
                        Log::warning('Imagick conversion failed, trying GD', ['error' => $e->getMessage()]);
                    }
                }
            }
            
            // Для быстрого анализа сжимаем до 512px
            $image = imagecreatefromstring($imageData);
            
            if (!$image) {
                Log::error('Failed to create image from string - skipping photo', [
                    'mime_type' => $mimeType,
                    'extension' => $extension ?? 'unknown',
                    'data_length' => strlen($imageData),
                    'message' => 'Image will be skipped, design will be text-only'
                ]);
                // ВРЕМЕННО: Возвращаем пустую строку чтобы пропустить это фото
                // После установки Imagick это будет работать
                throw new Exception('Unable to process image format - Imagick required for AVIF/HEIC');
            }
            
            $originalWidth = imagesx($image);
            $originalHeight = imagesy($image);
            
            // ✅ ИСПРАВЛЕНО: Увеличен размер до 2048px для детального анализа с 'detail: high'
            // GPT-4 Vision с high detail может обрабатывать до 2048x2048px
            // Это критично для точного распознавания архитектуры помещения
            $maxSize = 2048;
            if ($originalWidth > $maxSize || $originalHeight > $maxSize) {
                if ($originalWidth > $originalHeight) {
                    $newWidth = $maxSize;
                    $newHeight = intval($originalHeight * ($maxSize / $originalWidth));
                } else {
                    $newHeight = $maxSize;
                    $newWidth = intval($originalWidth * ($maxSize / $originalHeight));
                }
            } else {
                $newWidth = $originalWidth;
                $newHeight = $originalHeight;
            }
            
            $resizedImage = imagecreatetruecolor($newWidth, $newHeight);
            
            // Прозрачность для PNG
            if (strpos($mimeType, 'png') !== false) {
                imagealphablending($resizedImage, false);
                imagesavealpha($resizedImage, true);
                $transparent = imagecolorallocatealpha($resizedImage, 255, 255, 255, 127);
                imagefill($resizedImage, 0, 0, $transparent);
            }
            
            imagecopyresampled($resizedImage, $image, 0, 0, 0, 0, $newWidth, $newHeight, $originalWidth, $originalHeight);
            
            ob_start();
            if (strpos($mimeType, 'png') !== false) {
                imagepng($resizedImage, null, 6);
            } else {
                imagejpeg($resizedImage, null, 70);
            }
            $optimizedImageData = ob_get_clean();
            
            imagedestroy($image);
            imagedestroy($resizedImage);
            
            return base64_encode($optimizedImageData);
            
        } catch (Exception $e) {
            Log::warning('Image optimization failed', ['error' => $e->getMessage()]);
            return base64_encode(file_get_contents($imagePath));
        }
    }

    /**
     * Извлечение Stable Diffusion промпта из дизайна
     */
    private function extractStableDiffusionPrompt(string $designContent): ?string
    {
        if (preg_match('/\*\*Stable\s+Diffusion\s+Prompt\*\*:?\s*([^*]+?)(?=\*\*|$)/is', $designContent, $matches)) {
            $prompt = trim($matches[1]);
            
            Log::info('Extracted Stable Diffusion prompt from design', [
                'prompt_length' => strlen($prompt),
                'prompt_preview' => substr($prompt, 0, 150) . '...'
            ]);
            
            return $prompt;
        }
        
        Log::warning('Stable Diffusion Prompt section not found in design content');
        return null;
    }

    /**
     * Ресайз изображения под требования SDXL
     */
    private function resizeImageForSDXL(string $imagePath): ?string
    {
        // Допустимые размеры для SDXL
        $allowedDimensions = [
            ['width' => 1024, 'height' => 1024],
            ['width' => 1152, 'height' => 896],
            ['width' => 1216, 'height' => 832],
            ['width' => 1344, 'height' => 768],
            ['width' => 1536, 'height' => 640],
            ['width' => 640, 'height' => 1536],
            ['width' => 768, 'height' => 1344],
            ['width' => 832, 'height' => 1216],
            ['width' => 896, 'height' => 1152],
        ];

        try {
            // Получаем информацию об изображении
            $imageInfo = getimagesize($imagePath);
            if (!$imageInfo) {
                Log::error('Failed to get image size', ['path' => $imagePath]);
                return null;
            }

            [$origWidth, $origHeight] = $imageInfo;
            $origAspectRatio = $origWidth / $origHeight;

            // Находим ближайший допустимый размер по соотношению сторон
            $bestMatch = null;
            $smallestDiff = PHP_FLOAT_MAX;

            foreach ($allowedDimensions as $dim) {
                $aspectRatio = $dim['width'] / $dim['height'];
                $diff = abs($aspectRatio - $origAspectRatio);
                
                if ($diff < $smallestDiff) {
                    $smallestDiff = $diff;
                    $bestMatch = $dim;
                }
            }

            // Если уже правильный размер, возвращаем оригинал
            if ($origWidth === $bestMatch['width'] && $origHeight === $bestMatch['height']) {
                return $imagePath;
            }

            Log::info('Resizing image for SDXL', [
                'original' => "{$origWidth}x{$origHeight}",
                'target' => "{$bestMatch['width']}x{$bestMatch['height']}"
            ]);

            // Загружаем изображение
            $image = null;
            $mime = mime_content_type($imagePath);
            
            switch ($mime) {
                case 'image/jpeg':
                    $image = imagecreatefromjpeg($imagePath);
                    break;
                case 'image/png':
                    $image = imagecreatefrompng($imagePath);
                    break;
                case 'image/webp':
                    $image = imagecreatefromwebp($imagePath);
                    break;
                case 'image/avif':
                    $image = imagecreatefromavif($imagePath);
                    break;
                default:
                    Log::error('Unsupported image format', ['mime' => $mime]);
                    return null;
            }

            if (!$image) {
                return null;
            }

            // Создаём новое изображение с нужными размерами
            $resized = imagecreatetruecolor($bestMatch['width'], $bestMatch['height']);
            
            // Сохраняем прозрачность для PNG
            if ($mime === 'image/png') {
                imagealphablending($resized, false);
                imagesavealpha($resized, true);
            }

            // Ресайзим
            imagecopyresampled(
                $resized, $image,
                0, 0, 0, 0,
                $bestMatch['width'], $bestMatch['height'],
                $origWidth, $origHeight
            );

            // Сохраняем временный файл
            $tempPath = storage_path('app/designs/init_images/temp_' . uniqid() . '_' . basename($imagePath, '.avif') . '.png');
            imagepng($resized, $tempPath, 9);

            imagedestroy($image);
            imagedestroy($resized);

            return $tempPath;

        } catch (\Exception $e) {
            Log::error('Image resize failed', [
                'error' => $e->getMessage(),
                'path' => $imagePath
            ]);
            return null;
        }
    }

    /**
     * Генерация изображений через Stable Diffusion API (image-to-image)
     */
    private function generateStableDiffusionImages(string $prompt, string $initImagePath, int $imageCount): array
    {
        $config = config('services.stability');
        $apiKey = $config['api_key'] ?? null;
        $apiHost = $config['api_host'] ?? 'https://api.stability.ai';
        $engineId = $config['engine_id'] ?? 'stable-diffusion-xl-1024-v1-0';

        if (!$apiKey) {
            Log::error('Stability API key not configured');
            return [];
        }

        if (!file_exists($initImagePath)) {
            Log::error('Init image file not found', ['path' => $initImagePath]);
            return [];
        }

        // Ресайзим изображение под требования SDXL
        $originalPath = $initImagePath;
        $resizedPath = $this->resizeImageForSDXL($initImagePath);
        if (!$resizedPath) {
            Log::error('Failed to resize image for SDXL');
            return [];
        }
        
        $initImagePath = $resizedPath;

        $url = rtrim($apiHost, '/') . '/v1/generation/' . $engineId . '/image-to-image';
        
        $images = [];
        $startTime = microtime(true);

        Log::info('Stable Diffusion API request', [
            'url' => $url,
            'engine' => $engineId,
            'image_count' => $imageCount,
            'init_image' => basename($initImagePath)
        ]);

        try {
            // Формируем multipart/form-data запрос
            $boundary = '----WebKitFormBoundary' . uniqid();
            $postData = '';

            // Добавляем init_image
            $imageContent = file_get_contents($initImagePath);
            $imageMime = mime_content_type($initImagePath);
            $postData .= "--{$boundary}\r\n";
            $postData .= "Content-Disposition: form-data; name=\"init_image\"; filename=\"" . basename($initImagePath) . "\"\r\n";
            $postData .= "Content-Type: {$imageMime}\r\n\r\n";
            $postData .= $imageContent . "\r\n";

            // Параметры генерации (БЕЗ width и height для image-to-image!)
            // Высокое качество генерации
            $params = [
                'text_prompts[0][text]' => $prompt,
                'text_prompts[0][weight]' => 1,
                'init_image_mode' => 'IMAGE_STRENGTH',
                'image_strength' => 0.35,  // Больше трансформации для заметных изменений
                'steps' => 40,              // Высокое качество
                'cfg_scale' => 7,          // Высокая точность следования промпту
                'samples' => 1,            // Генерируем по 1 изображению (для параллелизма)
            ];

            foreach ($params as $key => $value) {
                $postData .= "--{$boundary}\r\n";
                $postData .= "Content-Disposition: form-data; name=\"{$key}\"\r\n\r\n";
                $postData .= "{$value}\r\n";
            }

            $postData .= "--{$boundary}--\r\n";

            // Отправляем запрос
            $ch = curl_init();
            curl_setopt_array($ch, [
                CURLOPT_URL => $url,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $postData,
                CURLOPT_HTTPHEADER => [
                    "Content-Type: multipart/form-data; boundary={$boundary}",
                    "Accept: application/json",
                    "Authorization: Bearer {$apiKey}",
                ],
                CURLOPT_TIMEOUT => 120,
            ]);

            $response = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            if ($httpCode !== 200) {
                Log::error('Stable Diffusion API error', [
                    'http_code' => $httpCode,
                    'response' => substr($response, 0, 500)
                ]);
                return [];
            }

            $responseData = json_decode($response, true);
            
            if (!isset($responseData['artifacts']) || !is_array($responseData['artifacts'])) {
                Log::error('Invalid Stable Diffusion API response', [
                    'response' => substr($response, 0, 500)
                ]);
                return [];
            }

            // Сохраняем сгенерированные изображения
            foreach ($responseData['artifacts'] as $index => $artifact) {
                if (!isset($artifact['base64'])) {
                    continue;
                }

                $imageData = base64_decode($artifact['base64']);
                $seed = $artifact['seed'] ?? $index;
                $filename = 'sd_' . time() . '_' . $seed . '.png';
                $storagePath = 'designs/generated/' . $filename;
                
                Storage::disk('public')->put($storagePath, $imageData);
                
                $images[] = [
                    'url' => Storage::disk('public')->url($storagePath),
                    'path' => $storagePath,
                    'seed' => $seed,
                    'prompt' => substr($prompt, 0, 200),
                    'index' => $index + 1
                ];
            }

            $duration = round(microtime(true) - $startTime, 2);
            Log::info('Stable Diffusion generation completed', [
                'images_generated' => count($images),
                'duration_seconds' => $duration
            ]);

            return $images;

        } catch (Exception $e) {
            Log::error('Stable Diffusion generation exception', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return [];
        } finally {
            // Очищаем временный файл
            if (isset($resizedPath) && isset($originalPath) && $resizedPath !== $originalPath && file_exists($resizedPath)) {
                @unlink($resizedPath);
            }
        }
    }
}
