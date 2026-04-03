<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\CustomerReview;
use Illuminate\Console\Command;

class RecalculateCustomerRatings extends Command
{
    protected $signature = 'ratings:recalculate-customer';
    protected $description = 'Recalculate all customer ratings based on existing reviews';

    public function handle()
    {
        $this->info('Starting customer ratings recalculation...');

        // Получаем всех пользователей, у которых есть отзывы как заказчики
        $customersWithReviews = User::whereHas('customerReviews')
            ->get();

        $this->info("Found {$customersWithReviews->count()} customers with reviews");

        $progressBar = $this->output->createProgressBar($customersWithReviews->count());
        $progressBar->start();

        $updatedCount = 0;

        foreach ($customersWithReviews as $customer) {
            try {
                // Пересчитываем рейтинг для каждого заказчика
                CustomerReview::recalculateCustomerRating($customer->id);
                $updatedCount++;
            } catch (\Exception $e) {
                $this->error("Failed to recalculate rating for customer {$customer->id}: " . $e->getMessage());
            }

            $progressBar->advance();
        }

        $progressBar->finish();
        $this->newLine();

        $this->info("Successfully updated ratings for {$updatedCount} customers");

        // Показываем статистику
        $totalCustomers = User::where('customer_reviews_count', '>', 0)->count();
        $avgRating = User::where('customer_reviews_count', '>', 0)->avg('customer_rating');
        
        $this->info("Total customers with reviews: {$totalCustomers}");
        $this->info("Average customer rating: " . round($avgRating ?? 0, 1));

        return Command::SUCCESS;
    }
}
