<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\UserWork;
use App\Models\WorkDirection;
use App\Models\WorkType;
use Illuminate\Console\Command;

class FixExecutorWork extends Command
{
    protected $signature = 'fix:executor-work';
    protected $description = 'Fix executor work categories to use proper keys';

    public function handle()
    {
        // Находим тестового исполнителя
        $executor = User::where('email', 'executor@test.com')->first();
        
        if (!$executor) {
            $this->error('Test executor not found!');
            return;
        }

        $this->info("Found executor: {$executor->name} (ID: {$executor->id})");

        // Удаляем старые записи
        UserWork::where('user_id', $executor->id)->delete();
        $this->info('Deleted old work records');

        // Создаем новые записи с правильными ключами
        $workCategories = [
            ['direction' => 'repair_and_construction', 'type' => 'handyman_by_hour'],
            ['direction' => 'repair_and_construction', 'type' => 'turnkey_renovation'],
            ['direction' => 'cleaning', 'type' => 'general_cleaning'],
        ];

        foreach ($workCategories as $category) {
            UserWork::create([
                'user_id' => $executor->id,
                'direction' => $category['direction'],
                'type' => $category['type'],
            ]);
            $this->info("Added: {$category['direction']} / {$category['type']}");
        }

        $this->info('✅ Work categories fixed!');

        // Тестируем API
        $this->info('Testing API...');
        $controller = new \App\Http\Controllers\ExecutorController();
        $request = new \Illuminate\Http\Request();
        
        try {
            $response = $controller->index($request);
            $data = json_decode($response->getContent(), true);
            
            $this->info("API Response success: " . ($data['success'] ? 'true' : 'false'));
            $this->info("Executors count: " . count($data['result']));
            
            if (count($data['result']) > 0) {
                $this->info("First executor: " . $data['result'][0]['name']);
                $this->info("Categories: " . implode(', ', $data['result'][0]['categories']));
            }
        } catch (\Exception $e) {
            $this->error("API Error: " . $e->getMessage());
        }
    }
}
