<?php

namespace App\Console\Commands;

use App\Models\Manager;
use Illuminate\Console\Command;

class UpdateManagerStats extends Command
{
    protected $signature = 'manager:update-stats {manager_id?}';
    protected $description = 'Update manager statistics';

    public function handle()
    {
        $managerId = $this->argument('manager_id');
        
        if ($managerId) {
            $manager = Manager::find($managerId);
            
            if (!$manager) {
                $this->error("Manager with ID {$managerId} not found");
                return Command::FAILURE;
            }
            
            $this->updateManager($manager);
        } else {
            $managers = Manager::all();
            
            $this->info("Updating stats for " . $managers->count() . " managers...");
            
            foreach ($managers as $manager) {
                $this->updateManager($manager);
            }
        }
        
        $this->info('✅ Statistics updated successfully!');
        
        return Command::SUCCESS;
    }
    
    private function updateManager(Manager $manager)
    {
        $this->line("Updating: {$manager->name} (ID: {$manager->id})");
        
        $partnersBefore = $manager->total_partners;
        
        $manager->updateStats();
        
        $manager->refresh();
        
        $this->line("  Partners: {$partnersBefore} → {$manager->total_partners}");
        $this->line("  Active: {$manager->active_partners}");
    }
}



