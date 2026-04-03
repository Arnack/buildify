<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use App\Enums\Users\Type;
use App\Enums\Users\Status;

echo "=== Активация неактивных исполнителей ===\n\n";

// Находим неактивных исполнителей
$inactiveExecutors = User::where('type', Type::Executor->value)
    ->where('status', '!=', Status::Active->value)
    ->get();

echo "Найдено неактивных исполнителей: " . $inactiveExecutors->count() . "\n\n";

if ($inactiveExecutors->count() > 0) {
    echo "Список неактивных исполнителей:\n";
    foreach ($inactiveExecutors as $executor) {
        $statusName = match($executor->status) {
            Status::Active->value => 'Active',
            Status::Inactive->value => 'Inactive',
            Status::Deleted->value => 'Deleted',
            default => "Unknown ({$executor->status})"
        };
        echo "  - ID: {$executor->id}, Имя: {$executor->name}, Статус: $statusName\n";
    }
    
    echo "\nАктивировать всех неактивных исполнителей? (y/n): ";
    $handle = fopen("php://stdin", "r");
    $line = trim(fgets($handle));
    fclose($handle);
    
    if (strtolower($line) === 'y' || strtolower($line) === 'yes' || strtolower($line) === 'д' || strtolower($line) === 'да') {
        $activated = 0;
        foreach ($inactiveExecutors as $executor) {
            $executor->status = Status::Active->value;
            $executor->save();
            $activated++;
            echo "✓ Активирован: {$executor->name} (ID: {$executor->id})\n";
        }
        echo "\n✅ Активировано исполнителей: $activated\n";
    } else {
        echo "\n❌ Активация отменена\n";
    }
} else {
    echo "✅ Все исполнители уже активны!\n";
}

// Показываем итоговую статистику
$activeExecutors = User::where('type', Type::Executor->value)
    ->where('status', Status::Active->value)
    ->get();

echo "\n" . str_repeat("=", 50) . "\n";
echo "Итого активных исполнителей: " . $activeExecutors->count() . "\n";
echo str_repeat("=", 50) . "\n";

