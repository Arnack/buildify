<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class CheckPerformance extends Command
{
    protected $signature = 'performance:check';
    protected $description = 'Check application performance and optimization status';

    public function handle()
    {
        $this->info('=== Laravel Performance Check ===');
        $this->newLine();

        // Check environment
        $env = config('app.env');
        $debug = config('app.debug');
        $this->checkStatus('Environment', $env === 'production' ? 'production ✅' : "$env ⚠️");
        $this->checkStatus('Debug Mode', $debug ? 'Enabled ⚠️ (slower)' : 'Disabled ✅');

        $this->newLine();
        $this->info('--- Optimization Status ---');

        // Check if caches exist
        $configCached = file_exists(base_path('bootstrap/cache/config.php'));
        $routesCached = file_exists(base_path('bootstrap/cache/routes-v7.php'));
        $viewsCached = count(glob(storage_path('framework/views/*.php'))) > 0;

        $this->checkStatus('Config Cached', $configCached ? 'Yes ✅' : 'No ⚠️ (run: artisan config:cache)');
        $this->checkStatus('Routes Cached', $routesCached ? 'Yes ✅' : 'No ⚠️ (run: artisan route:cache)');
        $this->checkStatus('Views Compiled', $viewsCached ? 'Yes ✅' : 'No ⚠️ (run: artisan view:cache)');

        // Check autoloader
        $vendorFile = base_path('vendor/composer/autoload_classmap.php');
        $autoloaderOptimized = file_exists($vendorFile) && filesize($vendorFile) > 1000;
        $this->checkStatus('Autoloader', $autoloaderOptimized ? 'Optimized ✅' : 'Not optimized ⚠️');

        $this->newLine();
        $this->info('--- Database Performance ---');

        // Test DB connection speed
        $start = microtime(true);
        try {
            DB::connection()->getPdo();
            $dbTime = round((microtime(true) - $start) * 1000, 2);
            $dbStatus = $dbTime < 50 ? "✅ {$dbTime}ms" : "⚠️ {$dbTime}ms (slow)";
            $this->checkStatus('DB Connection', $dbStatus);
        } catch (\Exception $e) {
            $this->checkStatus('DB Connection', '❌ Failed: ' . $e->getMessage());
        }

        // Test cache
        $this->newLine();
        $this->info('--- Cache Performance ---');
        
        $start = microtime(true);
        Cache::put('performance_test', 'test', 10);
        $writeTime = round((microtime(true) - $start) * 1000, 2);
        
        $start = microtime(true);
        $value = Cache::get('performance_test');
        $readTime = round((microtime(true) - $start) * 1000, 2);
        
        $this->checkStatus('Cache Write', "{$writeTime}ms " . ($writeTime < 10 ? '✅' : '⚠️'));
        $this->checkStatus('Cache Read', "{$readTime}ms " . ($readTime < 5 ? '✅' : '⚠️'));

        // Storage permissions
        $this->newLine();
        $this->info('--- Storage Status ---');
        
        $storageWritable = is_writable(storage_path());
        $logsWritable = is_writable(storage_path('logs'));
        
        $this->checkStatus('Storage Writable', $storageWritable ? 'Yes ✅' : 'No ❌');
        $this->checkStatus('Logs Writable', $logsWritable ? 'Yes ✅' : 'No ❌');

        // Log size
        $logSize = 0;
        $logFiles = glob(storage_path('logs/*.log'));
        foreach ($logFiles as $file) {
            $logSize += filesize($file);
        }
        $logSizeMB = round($logSize / 1024 / 1024, 2);
        $logStatus = $logSizeMB < 10 ? "✅ {$logSizeMB}MB" : "⚠️ {$logSizeMB}MB (consider cleanup)";
        $this->checkStatus('Log Files Size', $logStatus);

        $this->newLine();
        $this->info('=== Recommendations ===');
        
        if (!$configCached || !$routesCached || !$viewsCached) {
            $this->warn('⚠️  Run optimization: php artisan optimize');
        }
        
        if ($debug) {
            $this->warn('⚠️  Disable debug mode in production (APP_DEBUG=false)');
        }
        
        if ($logSizeMB > 50) {
            $this->warn('⚠️  Large log files detected. Consider: php artisan log:clear');
        }

        $this->newLine();
        $this->info('Quick optimization command:');
        $this->line('  docker exec buildify-php php artisan optimize');
    }

    private function checkStatus(string $label, string $value)
    {
        $this->line(sprintf('  %-25s %s', $label . ':', $value));
    }
}

