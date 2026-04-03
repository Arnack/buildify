<?php
/**
 * Генерация 3 изображений для Welcome Screen карусели
 * Использует OpenAI DALL-E 3 API
 */

require __DIR__ . '/vendor/autoload.php';

// Загружаем .env
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__);
$dotenv->load();

$openaiApiKey = $_ENV['OPENAI_API_KEY'] ?? null;

if (!$openaiApiKey) {
    die("❌ OPENAI_API_KEY not found in .env file\n");
}

echo "🎨 Generating Welcome Screen carousel images...\n\n";

// Промпты для 3 изображений карусели
$prompts = [
    [
        'title' => 'Construction & Repair Services',
        'filename' => 'welcome_slide_1.png',
        'prompt' => 'Modern mobile app interface showcasing construction and home repair services. Professional contractors working on home renovation, construction tools, blueprints. Clean, professional design with warm colors (orange, blue). High-quality, professional photography style. Arabic UAE construction scene. No text on image. Vertical orientation 1080x1920.',
    ],
    [
        'title' => 'AI Interior Design Generation',
        'filename' => 'welcome_slide_2.png',
        'prompt' => 'Futuristic AI-powered interior design visualization. Split screen showing: left side - empty room, right side - beautifully designed modern interior with furniture, plants, elegant decor. Holographic AI elements, blue and purple gradients. High-tech, sleek design. No text on image. Vertical orientation 1080x1920.',
    ],
    [
        'title' => 'Secure Deals & Partner Program',
        'filename' => 'welcome_slide_3.png',
        'prompt' => 'Professional business partnership and secure transactions concept. Handshake between business people, digital wallet icons, security shield symbols, money transfer visualization, trust and reliability theme. Green and gold accents. Modern, professional style. No text on image. Vertical orientation 1080x1920.',
    ],
];

// Создаем папку для сохранения изображений
$outputDir = __DIR__ . '/public/images/welcome';
if (!is_dir($outputDir)) {
    mkdir($outputDir, 0755, true);
    echo "📁 Created directory: $outputDir\n\n";
}

$client = OpenAI::client($openaiApiKey);

foreach ($prompts as $index => $imageData) {
    $slideNumber = $index + 1;
    echo "🖼️  Generating Slide {$slideNumber}: {$imageData['title']}\n";
    echo "   Prompt: " . substr($imageData['prompt'], 0, 80) . "...\n";
    
    try {
        $response = $client->images()->create([
            'model' => 'dall-e-3',
            'prompt' => $imageData['prompt'],
            'n' => 1,
            'size' => '1024x1792', // Вертикальная ориентация (близко к 1080x1920)
            'quality' => 'hd',
            'response_format' => 'url',
        ]);
        
        $imageUrl = $response->data[0]->url;
        echo "   ✅ Generated: $imageUrl\n";
        
        // Скачиваем изображение
        $imageContent = file_get_contents($imageUrl);
        $outputPath = $outputDir . '/' . $imageData['filename'];
        file_put_contents($outputPath, $imageContent);
        
        echo "   💾 Saved to: $outputPath\n";
        echo "   📊 Size: " . round(strlen($imageContent) / 1024, 2) . " KB\n\n";
        
        // Задержка между запросами (DALL-E 3 rate limit)
        if ($slideNumber < count($prompts)) {
            echo "   ⏳ Waiting 10 seconds before next generation...\n\n";
            sleep(10);
        }
        
    } catch (Exception $e) {
        echo "   ❌ Error: " . $e->getMessage() . "\n\n";
    }
}

echo "\n✨ Generation complete!\n\n";
echo "📋 Images saved to:\n";
echo "   - {$outputDir}/welcome_slide_1.png\n";
echo "   - {$outputDir}/welcome_slide_2.png\n";
echo "   - {$outputDir}/welcome_slide_3.png\n\n";

echo "🚀 Next steps:\n";
echo "   1. Copy images to mobile/src/assets/images/\n";
echo "   2. Images are already used in mobile/src/screens/Welcome.js\n";
echo "   3. Upload images to admin panel: Platform → Welcome Screen → Edit\n\n";

echo "📱 Mobile app images location:\n";
echo "   mobile/src/assets/images/welcome_slide_1.png\n";
echo "   mobile/src/assets/images/welcome_slide_2.png\n";
echo "   mobile/src/assets/images/welcome_slide_3.png\n\n";


