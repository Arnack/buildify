<?php
/**
 * Скачивание бесплатных изображений для Welcome Screen
 * Используем Unsplash API (бесплатные HD изображения)
 */

echo "🎨 Downloading Welcome Screen images from Unsplash...\n\n";

$outputDir = __DIR__ . '/public/images/welcome';
if (!is_dir($outputDir)) {
    mkdir($outputDir, 0755, true);
}

// Unsplash фотографии (бесплатные, HD качество)
$images = [
    [
        'title' => 'Construction & Repair Services',
        'filename' => 'welcome_slide_1.jpg',
        // Construction worker, blueprints, tools
        'url' => 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1080&h=1920&fit=crop&q=80',
    ],
    [
        'title' => 'AI Interior Design',
        'filename' => 'welcome_slide_2.jpg',
        // Modern interior design, beautiful living room
        'url' => 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1080&h=1920&fit=crop&q=80',
    ],
    [
        'title' => 'Secure Deals & Partnership',
        'filename' => 'welcome_slide_3.jpg',
        // Business handshake, partnership
        'url' => 'https://images.unsplash.com/photo-1560264280-88b68371db39?w=1080&h=1920&fit=crop&q=80',
    ],
];

foreach ($images as $index => $imageData) {
    $slideNumber = $index + 1;
    $outputPath = $outputDir . '/' . $imageData['filename'];
    
    echo "🖼️  Downloading Slide {$slideNumber}: {$imageData['title']}\n";
    echo "   URL: {$imageData['url']}\n";
    
    try {
        $context = stream_context_create([
            'http' => [
                'header' => "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            ]
        ]);
        
        $imageContent = @file_get_contents($imageData['url'], false, $context);
        
        if ($imageContent === false) {
            echo "   ⚠️  Failed to download, using fallback...\n";
            
            // Fallback: создаем простое цветное изображение
            $img = imagecreatetruecolor(1080, 1920);
            $colors = [
                imagecolorallocate($img, 255, 107, 53), // Orange
                imagecolorallocate($img, 102, 126, 234), // Purple
                imagecolorallocate($img, 17, 153, 142), // Green
            ];
            imagefill($img, 0, 0, $colors[$index]);
            imagejpeg($img, $outputPath, 90);
            imagedestroy($img);
            
            echo "   ✅ Created fallback image\n";
        } else {
            file_put_contents($outputPath, $imageContent);
            echo "   ✅ Downloaded successfully\n";
        }
        
        echo "   💾 Saved to: $outputPath\n";
        echo "   📊 Size: " . round(filesize($outputPath) / 1024, 2) . " KB\n\n";
        
    } catch (Exception $e) {
        echo "   ❌ Error: " . $e->getMessage() . "\n\n";
    }
}

echo "\n✨ Download complete!\n\n";
echo "📋 Images saved to:\n";
echo "   - {$outputDir}/welcome_slide_1.jpg\n";
echo "   - {$outputDir}/welcome_slide_2.jpg\n";
echo "   - {$outputDir}/welcome_slide_3.jpg\n\n";

// Копируем в мобильное приложение
$mobileImagesDir = dirname(__DIR__) . '/mobile/src/assets/images';
if (is_dir($mobileImagesDir)) {
    echo "📱 Copying to mobile app...\n";
    foreach ($images as $imageData) {
        $source = $outputDir . '/' . $imageData['filename'];
        $dest = $mobileImagesDir . '/' . str_replace('.jpg', '.png', $imageData['filename']);
        
        if (file_exists($source)) {
            copy($source, $dest);
            echo "   ✅ Copied {$imageData['filename']} → " . basename($dest) . "\n";
        }
    }
    echo "\n";
}

echo "🚀 Next steps:\n";
echo "   1. Images are ready in mobile/src/assets/images/\n";
echo "   2. Welcome.js already uses these images\n";
echo "   3. Restart mobile app to see carousel\n\n";


