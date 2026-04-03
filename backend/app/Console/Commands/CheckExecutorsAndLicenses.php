<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\Verification;
use Illuminate\Console\Command;

class CheckExecutorsAndLicenses extends Command
{
    protected $signature = 'check:executors-licenses';
    protected $description = 'Check all executors and licenses in database';

    public function handle()
    {
        $this->info('=== CHECKING EXECUTORS AND LICENSES ===');
        
        // Проверяем всех пользователей с типом executor
        $this->info("\n🔨 ALL EXECUTORS:");
        $executors = User::where('type', 0)->get();
        $this->info("Total executors: " . $executors->count());
        
        foreach ($executors as $executor) {
            $this->info("ID: {$executor->id}");
            $this->info("  Name: {$executor->name}");
            $this->info("  Email: {$executor->email}");
            $this->info("  Type: {$executor->type}");
            $this->info("  Status: {$executor->status}");
            $this->info("  Verification Status: {$executor->verification_status}");
            $this->info("  Created: {$executor->created_at}");
            $this->info("  ---");
        }
        
        // Проверяем активных исполнителей
        $this->info("\n✅ ACTIVE EXECUTORS (status=1):");
        $activeExecutors = User::where('type', 0)->where('status', 1)->get();
        $this->info("Active executors: " . $activeExecutors->count());
        
        foreach ($activeExecutors as $executor) {
            $this->info("  - {$executor->name} (ID: {$executor->id}, Email: {$executor->email})");
        }
        
        // Проверяем лицензии
        $this->info("\n📄 ALL LICENSES:");
        $licenses = Verification::all();
        $this->info("Total licenses: " . $licenses->count());
        
        foreach ($licenses as $license) {
            $user = User::find($license->user_id);
            $this->info("License ID: {$license->id}");
            $this->info("  User ID: {$license->user_id}");
            $this->info("  User Name: " . ($user ? $user->name : 'NOT FOUND'));
            $this->info("  User Email: " . ($user ? $user->email : 'NOT FOUND'));
            $this->info("  Status: {$license->status}");
            $this->info("  Created: {$license->created_at}");
            $this->info("  ---");
        }
        
        // Проверяем дубликаты email
        $this->info("\n📧 EMAIL DUPLICATES:");
        $emailGroups = User::selectRaw('email, COUNT(*) as count')
            ->groupBy('email')
            ->having('count', '>', 1)
            ->get();
            
        if ($emailGroups->count() > 0) {
            foreach ($emailGroups as $group) {
                $this->warn("Duplicate email: {$group->email} (count: {$group->count})");
                $users = User::where('email', $group->email)->get();
                foreach ($users as $user) {
                    $this->warn("  - ID: {$user->id}, Name: {$user->name}, Type: {$user->type}, Status: {$user->status}");
                }
            }
        } else {
            $this->info("No email duplicates found");
        }
        
        return Command::SUCCESS;
    }
}
