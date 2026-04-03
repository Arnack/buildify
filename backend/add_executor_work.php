<?php

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "=== Adding work to test executor ===\n\n";

// Находим тестового исполнителя
$executor = \App\Models\User::where('email', 'executor@test.com')->first();

if (!$executor) {
    echo "Test executor not found!\n";
    exit(1);
}

echo "Found executor: {$executor->name} (ID: {$executor->id})\n";

// Находим направление работ
$workDirection = \App\Models\WorkDirection::where('key', 'repair_and_construction')->first();

if (!$workDirection) {
    echo "Work direction not found!\n";
    exit(1);
}

echo "Found work direction: {$workDirection->name['en']} (ID: {$workDirection->id})\n";

// Находим тип работ
$workType = \App\Models\WorkType::where('key', 'handyman_by_hour')->first();

if (!$workType) {
    echo "Work type not found!\n";
    exit(1);
}

echo "Found work type: {$workType->name['en']} (ID: {$workType->id})\n";

// Создаем работу для исполнителя
$userWork = \App\Models\UserWork::create([
    'user_id' => $executor->id,
    'work_direction_id' => $workDirection->id,
    'work_type_id' => $workType->id,
    'is_active' => true,
]);

echo "Created user work: ID {$userWork->id}\n";

echo "\n=== Testing API ===\n";

// Тестируем API
$controller = new \App\Http\Controllers\ExecutorController();
$request = new \Illuminate\Http\Request();

try {
    $response = $controller->index($request);
    $data = json_decode($response->getContent(), true);
    
    echo "API Response success: " . ($data['success'] ? 'true' : 'false') . "\n";
    echo "Executors count: " . count($data['result']) . "\n";
    
    if (count($data['result']) > 0) {
        echo "First executor: " . $data['result'][0]['name'] . "\n";
    }
} catch (Exception $e) {
    echo "API Error: " . $e->getMessage() . "\n";
}

echo "\nDone!\n";
