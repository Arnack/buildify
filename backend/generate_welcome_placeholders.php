<?php
/**
 * Генерация placeholder изображений для Welcome Screen (SVG → PNG)
 * Альтернатива DALL-E 3 для регионов с ограничениями
 */

echo "🎨 Generating Welcome Screen placeholder images...\n\n";

$outputDir = __DIR__ . '/public/images/welcome';
if (!is_dir($outputDir)) {
    mkdir($outputDir, 0755, true);
}

// Создаем 3 красивых SVG изображения
$svgs = [
    [
        'filename' => 'welcome_slide_1.svg',
        'title' => 'Construction & Repair',
        'svg' => <<<SVG
<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#FF6B35;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#F7931E;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="1080" height="1920" fill="url(#grad1)"/>
  
  <!-- Construction Icon -->
  <g transform="translate(540, 800)">
    <!-- Hard Hat -->
    <ellipse cx="0" cy="0" rx="180" ry="40" fill="#FFC107" opacity="0.3"/>
    <path d="M -150,-20 Q -150,-150 0,-180 Q 150,-150 150,-20 Z" fill="#FFC107" stroke="#F57C00" stroke-width="8"/>
    <rect x="-180" y="-20" width="360" height="30" rx="15" fill="#F57C00"/>
    
    <!-- Tool Icon -->
    <g transform="translate(-200, 200)">
      <rect x="0" y="0" width="80" height="20" rx="10" fill="#424242" transform="rotate(45)"/>
      <circle cx="0" cy="0" r="15" fill="#FFF"/>
    </g>
    
    <!-- Hammer Icon -->
    <g transform="translate(200, 200)">
      <rect x="0" y="0" width="20" height="120" rx="10" fill="#8D6E63"/>
      <rect x="-30" y="-40" width="80" height="50" rx="5" fill="#616161"/>
    </g>
  </g>
  
  <!-- Text placeholders (будут заменены в React Native) -->
  <text x="540" y="1400" font-family="Arial, sans-serif" font-size="60" font-weight="bold" fill="#FFF" text-anchor="middle">
    Your Home,
  </text>
  <text x="540" y="1480" font-family="Arial, sans-serif" font-size="60" font-weight="bold" fill="#FFF" text-anchor="middle">
    Our Expertise
  </text>
  <text x="540" y="1580" font-family="Arial, sans-serif" font-size="36" fill="#FFF" text-anchor="middle" opacity="0.9">
    Find trusted professionals
  </text>
  <text x="540" y="1630" font-family="Arial, sans-serif" font-size="36" fill="#FFF" text-anchor="middle" opacity="0.9">
    for all your construction needs
  </text>
</svg>
SVG
    ],
    [
        'filename' => 'welcome_slide_2.svg',
        'title' => 'AI Design Generation',
        'svg' => <<<SVG
<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="1080" height="1920" fill="url(#grad2)"/>
  
  <!-- AI Brain Icon -->
  <g transform="translate(540, 750)">
    <circle cx="0" cy="0" r="200" fill="#E8EAF6" opacity="0.3"/>
    <circle cx="0" cy="0" r="150" fill="none" stroke="#9FA8DA" stroke-width="8" stroke-dasharray="20 10"/>
    
    <!-- Neural Network Pattern -->
    <circle cx="-80" cy="-60" r="20" fill="#5C6BC0"/>
    <circle cx="80" cy="-60" r="20" fill="#5C6BC0"/>
    <circle cx="-80" cy="60" r="20" fill="#5C6BC0"/>
    <circle cx="80" cy="60" r="20" fill="#5C6BC0"/>
    <circle cx="0" cy="0" r="30" fill="#3F51B5"/>
    
    <line x1="-80" y1="-60" x2="0" y2="0" stroke="#7986CB" stroke-width="3"/>
    <line x1="80" y1="-60" x2="0" y2="0" stroke="#7986CB" stroke-width="3"/>
    <line x1="-80" y1="60" x2="0" y2="0" stroke="#7986CB" stroke-width="3"/>
    <line x1="80" y1="60" x2="0" y2="0" stroke="#7986CB" stroke-width="3"/>
    
    <!-- Sparkles -->
    <g opacity="0.8">
      <path d="M -180,-120 l 12,20 l 20,12 l -20,12 l -12,20 l -12,-20 l -20,-12 l 20,-12 Z" fill="#FFF"/>
      <path d="M 180,120 l 12,20 l 20,12 l -20,12 l -12,20 l -12,-20 l -20,-12 l 20,-12 Z" fill="#FFF"/>
      <path d="M 220,-80 l 8,14 l 14,8 l -14,8 l -8,14 l -8,-14 l -14,-8 l 14,-8 Z" fill="#FFD700"/>
    </g>
  </g>
  
  <!-- Room Icon -->
  <g transform="translate(540, 1100)">
    <rect x="-120" y="-80" width="240" height="160" rx="10" fill="#FFF" opacity="0.3"/>
    <rect x="-100" y="-60" width="200" height="120" fill="none" stroke="#FFF" stroke-width="4" stroke-dasharray="10 5"/>
  </g>
  
  <text x="540" y="1400" font-family="Arial, sans-serif" font-size="60" font-weight="bold" fill="#FFF" text-anchor="middle">
    Design Your
  </text>
  <text x="540" y="1480" font-family="Arial, sans-serif" font-size="60" font-weight="bold" fill="#FFF" text-anchor="middle">
    Dream Space
  </text>
  <text x="540" y="1580" font-family="Arial, sans-serif" font-size="36" fill="#FFF" text-anchor="middle" opacity="0.9">
    AI-powered interior design
  </text>
  <text x="540" y="1630" font-family="Arial, sans-serif" font-size="36" fill="#FFF" text-anchor="middle" opacity="0.9">
    tailored to your taste
  </text>
</svg>
SVG
    ],
    [
        'filename' => 'welcome_slide_3.svg',
        'title' => 'Secure & Rewarding',
        'svg' => <<<SVG
<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad3" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#11998e;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#38ef7d;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="1080" height="1920" fill="url(#grad3)"/>
  
  <!-- Shield Icon -->
  <g transform="translate(540, 800)">
    <path d="M 0,-200 Q -150,-160 -150,0 Q -150,150 0,240 Q 150,150 150,0 Q 150,-160 0,-200 Z" 
          fill="#FFF" opacity="0.3" stroke="#FFF" stroke-width="8"/>
    <path d="M 0,-180 Q -130,-145 -130,0 Q -130,130 0,210 Q 130,130 130,0 Q 130,-145 0,-180 Z" 
          fill="none" stroke="#FFF" stroke-width="6"/>
    
    <!-- Checkmark -->
    <path d="M -60,0 L -20,60 L 80,-80" fill="none" stroke="#FFF" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    
    <!-- Coins -->
    <g transform="translate(-180, 150)">
      <ellipse cx="0" cy="0" rx="40" ry="10" fill="#FFD700" opacity="0.3"/>
      <circle cx="0" cy="-5" r="40" fill="#FFD700" stroke="#FFA000" stroke-width="4"/>
      <text x="0" y="5" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="#F57C00" text-anchor="middle">$</text>
    </g>
    
    <!-- Gift -->
    <g transform="translate(180, 150)">
      <rect x="-40" y="-20" width="80" height="60" rx="5" fill="#E91E63"/>
      <rect x="-50" y="-30" width="100" height="20" rx="5" fill="#EC407A"/>
      <path d="M 0,-40 Q -20,-60 -40,-40 Q -20,-20 0,-40 Q 20,-20 40,-40 Q 20,-60 0,-40" fill="#F8BBD0"/>
    </g>
  </g>
  
  <text x="540" y="1400" font-family="Arial, sans-serif" font-size="60" font-weight="bold" fill="#FFF" text-anchor="middle">
    Secure &
  </text>
  <text x="540" y="1480" font-family="Arial, sans-serif" font-size="60" font-weight="bold" fill="#FFF" text-anchor="middle">
    Rewarding
  </text>
  <text x="540" y="1580" font-family="Arial, sans-serif" font-size="36" fill="#FFF" text-anchor="middle" opacity="0.9">
    Peace of mind with secure deals
  </text>
  <text x="540" y="1630" font-family="Arial, sans-serif" font-size="36" fill="#FFF" text-anchor="middle" opacity="0.9">
    and partner rewards program
  </text>
</svg>
SVG
    ],
];

foreach ($svgs as $index => $data) {
    $slideNumber = $index + 1;
    $svgPath = $outputDir . '/' . $data['filename'];
    $pngPath = str_replace('.svg', '.png', $svgPath);
    
    file_put_contents($svgPath, $data['svg']);
    echo "✅ Created Slide {$slideNumber}: {$data['title']}\n";
    echo "   SVG: $svgPath\n";
    
    // Конвертируем SVG в PNG (если доступен ImageMagick)
    if (function_exists('exec')) {
        $convertCmd = "convert -background none -density 300 \"$svgPath\" \"$pngPath\" 2>&1";
        $output = [];
        $returnCode = 0;
        exec($convertCmd, $output, $returnCode);
        
        if ($returnCode === 0 && file_exists($pngPath)) {
            echo "   PNG: $pngPath\n";
            echo "   📊 Size: " . round(filesize($pngPath) / 1024, 2) . " KB\n\n";
        } else {
            echo "   ⚠️  ImageMagick not available, keeping SVG only\n\n";
        }
    }
}

echo "\n✨ Generation complete!\n\n";
echo "📋 Files created in: $outputDir\n\n";

echo "🚀 Next steps:\n";
echo "   1. Copy SVG/PNG files to: mobile/src/assets/images/\n";
echo "   2. Update Welcome.js to use these images\n";
echo "   3. Or upload to admin panel for carousel\n\n";

// Создаем инструкцию для копирования
$mobileDir = __DIR__ . '/../mobile/src/assets/images';
if (is_dir($mobileDir)) {
    echo "📱 Quick copy command:\n";
    echo "   cp {$outputDir}/welcome_slide_*.png {$mobileDir}/\n\n";
}


