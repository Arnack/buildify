<?php

namespace App\Console\Commands;

use App\Models\Partner;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class DeletePartner extends Command
{
    protected $signature = 'partner:delete {partner_id}';
    protected $description = 'Delete a partner and related data with detailed logging';

    public function handle()
    {
        $partnerId = $this->argument('partner_id');
        
        $partner = Partner::find($partnerId);
        
        if (!$partner) {
            $this->error("Partner with ID {$partnerId} not found");
            return Command::FAILURE;
        }
        
        $this->info("Partner found: {$partner->name} (ID: {$partner->id})");
        $this->info("User ID: " . ($partner->user_id ?? 'null'));
        $this->info("Manager ID: " . ($partner->manager_id ?? 'null'));
        
        // Проверяем связи
        $rewardsCount = $partner->rewards()->count();
        $referredUsersCount = $partner->referredUsers()->count();
        
        $this->info("Rewards: {$rewardsCount}");
        $this->info("Referred users: {$referredUsersCount}");
        
        $this->newLine();
        
        if (!$this->confirm('Do you want to delete this partner?', true)) {
            $this->info('Deletion cancelled');
            return Command::SUCCESS;
        }
        
        DB::beginTransaction();
        
        try {
            // 1. Удаляем связи с пользователями (обнуляем partner_id)
            if ($referredUsersCount > 0) {
                $this->info("Setting partner_id to NULL for {$referredUsersCount} referred users...");
                User::where('partner_id', $partner->partner_id)->update(['partner_id' => null]);
            }
            
            // 2. Удаляем партнёра (каскадно удалятся rewards)
            $this->info('Deleting partner...');
            $userId = $partner->user_id;
            $managerId = $partner->manager_id;
            $partner->delete();
            $this->info('Partner deleted');
            
            // 3. Удаляем связанного пользователя
            if ($userId) {
                $this->info("Deleting user ID {$userId}...");
                $user = User::find($userId);
                if ($user) {
                    $user->delete();
                    $this->info('User deleted');
                } else {
                    $this->warn("User ID {$userId} not found");
                }
            }
            
            // 4. Обновляем статистику менеджера
            if ($managerId) {
                $this->info("Updating manager #{$managerId} stats...");
                $manager = \App\Models\Manager::find($managerId);
                if ($manager) {
                    $manager->updateStats();
                    $this->info('Manager stats updated');
                } else {
                    $this->warn("Manager ID {$managerId} not found");
                }
            }
            
            DB::commit();
            
            $this->info('✅ Partner successfully deleted!');
            
            return Command::SUCCESS;
            
        } catch (\Exception $e) {
            DB::rollBack();
            
            $this->error('❌ Error deleting partner: ' . $e->getMessage());
            $this->error('Stack trace:');
            $this->line($e->getTraceAsString());
            
            return Command::FAILURE;
        }
    }
}

