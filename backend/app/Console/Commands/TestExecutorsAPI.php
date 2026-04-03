<?php

namespace App\Console\Commands;

use App\Http\Controllers\ExecutorController;
use App\Models\User;
use App\Models\UserWork;
use Illuminate\Console\Command;
use Illuminate\Http\Request;

class TestExecutorsAPI extends Command
{
    protected $signature = 'test:executors-api';
    protected $description = 'Test executors API and fix data if needed';

    public function handle()
    {
        $this->info('=== Testing Executors API ===');

        // Находим тестового исполнителя
        $executor = User::where('email', 'executor@test.com')->first();
        
        if (!$executor) {
            $this->error('Test executor not found!');
            return;
        }

        $this->info("Found executor: {$executor->name} (ID: {$executor->id})");
        $this->info("Type: {$executor->type}, Status: {$executor->status}");

        // Проверяем работы
        $works = UserWork::where('user_id', $executor->id)->get();
        $this->info("Work records: " . $works->count());
        
        foreach ($works as $work) {
            $this->line("- {$work->direction} / {$work->type}");
        }

        // Если нет работ, создаем их
        if ($works->count() == 0) {
            $this->info('No work records found, creating them...');
            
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
                $this->info("Created: {$category['direction']} / {$category['type']}");
            }
        }

        // Тестируем API
        $this->info('Testing API...');
        $controller = new ExecutorController();
        $request = new Request();
        
        try {
            $response = $controller->index($request);
            $data = json_decode($response->getContent(), true);
            
            $this->info("API Response success: " . ($data['success'] ? 'true' : 'false'));
            $this->info("Executors count: " . count($data['result']));
            
            if (count($data['result']) > 0) {
                $firstExecutor = $data['result'][0];
                $this->info("First executor: " . $firstExecutor['name']);
                $this->info("Categories: " . implode(', ', $firstExecutor['categories']));
            } else {
                $this->error('No executors returned by API!');
            }
        } catch (\Exception $e) {
            $this->error("API Error: " . $e->getMessage());
        }

        return Command::SUCCESS;
    }
}
