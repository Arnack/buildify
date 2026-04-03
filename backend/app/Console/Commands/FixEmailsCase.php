<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\Partner;
use App\Models\Manager;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class FixEmailsCase extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'fix:emails-case 
                            {--dry-run : Show what would be changed without actually changing}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fix email case (lowercase) and partner_level for managers in database';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $dryRun = $this->option('dry-run');
        
        if ($dryRun) {
            $this->warn('🔍 DRY RUN MODE - No changes will be made');
        }
        
        $this->info('🔧 Fixing email case and partner levels in database...');
        $this->newLine();

        if (!$dryRun) {
            DB::beginTransaction();
        }

        try {
            $totalFixed = 0;
            
            // 1. Исправляем users
            $this->info('📧 Fixing users table:');
            $users = User::whereRaw('email != LOWER(email)')->get();
            
            if ($users->isEmpty()) {
                $this->line('   ✅ No users with uppercase emails found');
            } else {
                foreach ($users as $user) {
                    $oldEmail = $user->email;
                    $newEmail = strtolower($oldEmail);
                    
                    // Проверяем, нет ли конфликта
                    $conflict = User::where('email', $newEmail)->where('id', '!=', $user->id)->first();
                    if ($conflict) {
                        $this->warn("   ⚠️  CONFLICT: Cannot convert '{$oldEmail}' to '{$newEmail}' - email already exists (user_id: {$conflict->id})");
                        continue;
                    }
                    
                    if (!$dryRun) {
                        $user->email = $newEmail;
                        $user->save();
                    }
                    
                    $this->line("   ✅ User #{$user->id} ({$user->name}): '{$oldEmail}' → '{$newEmail}'");
                    $totalFixed++;
                }
            }
            
            // 2. Исправляем managers
            $this->newLine();
            $this->info('👔 Fixing managers table:');
            $managers = Manager::whereRaw('email != LOWER(email)')->get();
            
            if ($managers->isEmpty()) {
                $this->line('   ✅ No managers with uppercase emails found');
            } else {
                foreach ($managers as $manager) {
                    $oldEmail = $manager->email;
                    $newEmail = strtolower($oldEmail);
                    
                    if (!$dryRun) {
                        $manager->email = $newEmail;
                        $manager->save();
                    }
                    
                    $this->line("   ✅ Manager #{$manager->id}: '{$oldEmail}' → '{$newEmail}'");
                    $totalFixed++;
                }
            }
            
            // 3. Исправляем partners
            $this->newLine();
            $this->info('🤝 Fixing partners table:');
            $partners = Partner::whereRaw('email != LOWER(email)')->get();
            
            if ($partners->isEmpty()) {
                $this->line('   ✅ No partners with uppercase emails found');
            } else {
                foreach ($partners as $partner) {
                    $oldEmail = $partner->email;
                    $newEmail = strtolower($oldEmail);
                    
                    if (!$dryRun) {
                        $partner->email = $newEmail;
                        $partner->save();
                    }
                    
                    $this->line("   ✅ Partner #{$partner->id}: '{$oldEmail}' → '{$newEmail}'");
                    $totalFixed++;
                }
            }
            
            // 4. Исправляем partner_level для менеджеров
            $this->newLine();
            $this->info('👔 Fixing partner_level for managers:');
            $managerPartners = Partner::whereHas('user', function($query) {
                $query->where('type', 3)->where('partner_level', 1);
            })->where(function($query) {
                $query->where('partner_level', '!=', 1)->orWhereNull('partner_level');
            })->get();
            
            if ($managerPartners->isEmpty()) {
                $this->line('   ✅ All manager partners have correct partner_level');
            } else {
                foreach ($managerPartners as $partner) {
                    $oldLevel = $partner->partner_level;
                    
                    if (!$dryRun) {
                        $partner->partner_level = 1; // Manager level
                        $partner->save();
                    }
                    
                    $this->line("   ✅ Partner #{$partner->id} ({$partner->name}): level {$oldLevel} → 1 (Manager)");
                    $totalFixed++;
                }
            }
            
            if (!$dryRun) {
                DB::commit();
            }
            
            $this->newLine();
            
            if ($dryRun) {
                $this->info("✅ Dry run complete! Found {$totalFixed} issue(s) that need fixing.");
                $this->line("   Run without --dry-run to actually fix them.");
            } else {
                $this->info("✅ All issues fixed successfully!");
                $this->newLine();
                $this->info('📊 Summary:');
                $this->line("   Users (emails) fixed: " . $users->count());
                $this->line("   Managers (emails) fixed: " . $managers->count());
                $this->line("   Partners (emails) fixed: " . $partners->count());
                $this->line("   Manager partners (levels) fixed: " . $managerPartners->count());
                $this->line("   Total: {$totalFixed}");
            }
            
            return Command::SUCCESS;
            
        } catch (\Exception $e) {
            if (!$dryRun) {
                DB::rollBack();
            }
            
            $this->error("❌ Error: " . $e->getMessage());
            return Command::FAILURE;
        }
    }
}

