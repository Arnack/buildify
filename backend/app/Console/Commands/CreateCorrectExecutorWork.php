<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\UserWork;
use Illuminate\Console\Command;

class CreateCorrectExecutorWork extends Command
{
    protected $signature = 'create:correct-executor-work';
    protected $description = 'Create correct work categories for test executor';

    public function handle()
    {
        // Находим тестового исполнителя
        $executor = User::where('email', 'executor@test.com')->first();
        
        if (!$executor) {
            $this->error('Test executor not found!');
            return;
        }

        $this->info("Found executor: {$executor->name} (ID: {$executor->id})");

        // Удаляем все старые записи
        UserWork::where('user_id', $executor->id)->delete();
        $this->info('Deleted old work records');

        // Создаем новые записи с правильными ключами из WorkDirectionsAndTypesSeeder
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

        $this->info('✅ Work categories created successfully!');
        
        // Проверяем результат
        $works = UserWork::where('user_id', $executor->id)->get();
        $this->info("Total work records: " . $works->count());
        
        return Command::SUCCESS;
    }
}
