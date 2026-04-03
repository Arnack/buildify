<?php

namespace App\Console\Commands;

use App\Models\Tariff;
use App\Models\User;
use Illuminate\Console\Command;

class MigrateSubscriptionData extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'subscription:migrate-data {--reset : Reset all user counters to 0}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Migrate subscription data from old structure to new (orders → leads, contacts → response_slots)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting subscription data migration...');
        $this->newLine();
        
        // 1. Проверяем, что миграции БД уже выполнены
        if (!$this->checkMigrationsApplied()) {
            $this->error('Database migrations have not been applied yet!');
            $this->error('Please run: php artisan migrate');
            return 1;
        }
        
        // 2. Обновляем значения по умолчанию для существующих тарифов
        $this->info('Updating default values for existing tariffs...');
        
        $updatedTariffs = Tariff::whereNull('max_response_slots')
            ->orWhere('max_response_slots', 0)
            ->update(['max_response_slots' => 5]); // Значение по умолчанию
        
        $this->info("Updated {$updatedTariffs} tariffs with default max_response_slots = 5");
        $this->newLine();
        
        // 3. Сбрасываем счетчики пользователей (опционально)
        if ($this->option('reset')) {
            $this->warn('Resetting all user counters to 0...');
            
            $updatedUsers = User::where('type', 0) // Только исполнители
                ->update(['used_leads_count' => 0]);
            
            $this->info("Reset counters for {$updatedUsers} executors.");
        } else {
            $this->info('Counters preserved (use --reset flag to reset all counters)');
        }
        
        $this->newLine();
        
        // 4. Статистика
        $this->displayStatistics();
        
        $this->newLine();
        $this->info('✅ Subscription data migration completed successfully!');
        
        return 0;
    }
    
    /**
     * Проверяет, что миграции БД применены
     */
    private function checkMigrationsApplied(): bool
    {
        try {
            // Проверяем наличие новых полей
            $tariffColumns = \DB::getSchemaBuilder()->getColumnListing('tariffs');
            $userColumns = \DB::getSchemaBuilder()->getColumnListing('users');
            
            return in_array('max_leads', $tariffColumns) 
                && in_array('max_response_slots', $tariffColumns)
                && in_array('used_leads_count', $userColumns);
        } catch (\Exception $e) {
            return false;
        }
    }
    
    /**
     * Отображает статистику по тарифам и пользователям
     */
    private function displayStatistics(): void
    {
        $this->info('📊 Statistics:');
        $this->table(
            ['Metric', 'Value'],
            [
                ['Active Tariffs', Tariff::where('is_active', true)->count()],
                ['Total Executors', User::where('type', 0)->count()],
                ['Executors with Active Subscription', User::where('type', 0)->whereNotNull('subscription_ends_at')->where('subscription_ends_at', '>', now())->count()],
                ['Total Used Leads', User::where('type', 0)->sum('used_leads_count')],
            ]
        );
    }
}
