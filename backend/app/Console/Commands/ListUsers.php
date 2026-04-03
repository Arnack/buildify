<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class ListUsers extends Command
{
    protected $signature = 'users:list';
    protected $description = 'List all users';

    public function handle()
    {
        $users = User::all();
        
        $this->info('=== All Users ===');
        $this->info('');
        
        foreach ($users as $user) {
            $typeLabel = match($user->type) {
                0 => '🔧 Executor',
                1 => '👤 Customer',
                2 => '🤝 Mediator',
                default => '❓ Unknown'
            };
            
            $this->info("ID: {$user->id}");
            $this->info("Name: {$user->name}");
            $this->info("Email: {$user->email}");
            $this->info("Type: {$typeLabel}");
            $this->info("Phone: {$user->phone}");
            $this->info('---');
        }
        
        $this->info("Total: {$users->count()} users");
    }
}

