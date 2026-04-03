<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\UserWork;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class CheckAndCreateExecutor extends Command
{
    protected $signature = 'check:create-executor';
    protected $description = 'Check and create test executor if needed';

    public function handle()
    {
        $this->info('=== Checking and Creating Test Executor ===');

        // Проверяем, есть ли тестовый исполнитель
        $executor = User::where('email', 'executor@test.com')->first();
        
        if ($executor) {
            $this->info("✅ Executor found: {$executor->name}");
            $this->info("   ID: {$executor->id}");
            $this->info("   Type: {$executor->type}");
            $this->info("   Status: {$executor->status}");
            $this->info("   Email verified: " . ($executor->email_verified_at ? 'Yes' : 'No'));
        } else {
            $this->info('❌ Executor not found, creating...');
            
            $executor = User::create([
                'name' => 'Тестовый Исполнитель',
                'email' => 'executor@test.com',
                'password' => Hash::make('Test123!'),
                'type' => 0, // Executor
                'phone' => '+971501234568',
                'status' => 0, // Active (0 = Active, 1 = Inactive)
                'verification_status' => 1, // Approved (0 = Pending, 1 = Approved, 2 = Rejected)
                'email_verified_at' => now(),
            ]);
            
            $this->info("✅ Executor created: {$executor->name} (ID: {$executor->id})");
        }

        // Проверяем работы
        $works = UserWork::where('user_id', $executor->id)->get();
        $this->info("Work records: " . $works->count());
        
        if ($works->count() == 0) {
            $this->info('Creating work records...');
            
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
                $this->info("   Created: {$category['direction']} / {$category['type']}");
            }
        }

        // Тестируем запрос
        $this->info('Testing query...');
        $executors = User::where('type', 0)->where('status', 1)->get();
        $this->info("Found executors: " . $executors->count());
        
        foreach ($executors as $exec) {
            $this->info("   - {$exec->name} (ID: {$exec->id}, Status: {$exec->status})");
        }

        return Command::SUCCESS;
    }
}
