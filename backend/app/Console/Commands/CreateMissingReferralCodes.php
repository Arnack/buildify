<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\ReferralCode;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CreateMissingReferralCodes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'referrals:create-missing-codes 
                            {--force : Force creation even if codes exist}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Create referral codes for all users who don\'t have one';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('🔍 Checking for users without referral codes...');

        // Получаем пользователей без промокодов
        $usersWithoutCodes = User::whereDoesntHave('referralCode')->get();

        if ($usersWithoutCodes->isEmpty()) {
            $this->info('✅ All users already have referral codes!');
            return Command::SUCCESS;
        }

        $totalUsers = $usersWithoutCodes->count();
        $this->info("📊 Found {$totalUsers} users without referral codes");
        $this->newLine();

        $bar = $this->output->createProgressBar($totalUsers);
        $bar->start();

        $created = 0;
        $errors = 0;

        foreach ($usersWithoutCodes as $user) {
            try {
                $code = ReferralCode::createForUser($user);
                $created++;
                
                $this->info("\n✅ Created code {$code->code} for user {$user->email} (ID: {$user->id})");
            } catch (\Exception $e) {
                $errors++;
                $this->error("\n❌ Failed to create code for user {$user->email} (ID: {$user->id}): {$e->getMessage()}");
            }
            
            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        // Результаты
        $this->info("📊 Summary:");
        $this->table(
            ['Metric', 'Count'],
            [
                ['Total users without codes', $totalUsers],
                ['Successfully created', $created],
                ['Errors', $errors],
            ]
        );

        // Проверка после создания
        $this->info('🔍 Verifying...');
        $stillMissing = User::whereDoesntHave('referralCode')->count();
        
        if ($stillMissing === 0) {
            $this->info('✅ All users now have referral codes!');
            return Command::SUCCESS;
        } else {
            $this->warn("⚠️  Still {$stillMissing} users without codes. Please check the errors above.");
            return Command::FAILURE;
        }
    }
}

