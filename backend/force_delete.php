#!/usr/bin/env php
<?php

echo "🗑️  Force deleting manager...\n\n";

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use App\Models\Manager;
use App\Models\Partner;
use Illuminate\Support\Facades\DB;

$email = 'manager.evgeny@gmail.com';

try {
    DB::beginTransaction();
    
    // Находим пользователя
    $user = User::where('email', $email)->first();
    
    if (!$user) {
        echo "❌ User not found: {$email}\n";
        exit(0);
    }
    
    echo "Found user: {$user->name} (ID: {$user->id}, Type: {$user->type})\n\n";
    
    // Находим Manager profile
    $manager = Manager::where('email', $email)->first();
    if ($manager) {
        echo "Found manager profile (ID: {$manager->id})\n";
        
        // Отвязываем партнёров
        $partnersCount = Partner::where('manager_id', $manager->id)->count();
        if ($partnersCount > 0) {
            echo "Unlinking {$partnersCount} partner(s)...\n";
            Partner::where('manager_id', $manager->id)->update(['manager_id' => null]);
            echo "✅ Partners unlinked\n";
        }
        
        // Удаляем Manager profile
        $manager->delete();
        echo "✅ Manager profile deleted\n";
    } else {
        echo "⚠️  No manager profile found\n";
    }
    
    // Находим Partner profile
    $partner = Partner::where('user_id', $user->id)->first();
    if ($partner) {
        echo "\nFound partner profile (ID: {$partner->id})\n";
        
        // Удаляем rewards
        $rewardsCount = DB::table('partner_rewards')->where('partner_id', $partner->id)->count();
        if ($rewardsCount > 0) {
            DB::table('partner_rewards')->where('partner_id', $partner->id)->delete();
            echo "✅ Deleted {$rewardsCount} reward(s)\n";
        }
        
        // Удаляем withdrawals
        $withdrawalsCount = DB::table('partner_withdrawals')->where('partner_id', $partner->id)->count();
        if ($withdrawalsCount > 0) {
            DB::table('partner_withdrawals')->where('partner_id', $partner->id)->delete();
            echo "✅ Deleted {$withdrawalsCount} withdrawal(s)\n";
        }
        
        $partner->delete();
        echo "✅ Partner profile deleted\n";
    } else {
        echo "⚠️  No partner profile found\n";
    }
    
    // Удаляем токены
    $tokensCount = DB::table('personal_access_tokens')->where('tokenable_id', $user->id)->count();
    if ($tokensCount > 0) {
        DB::table('personal_access_tokens')->where('tokenable_id', $user->id)->delete();
        echo "\n✅ Deleted {$tokensCount} token(s)\n";
    }
    
    // Удаляем User
    $user->delete();
    echo "✅ User deleted\n";
    
    DB::commit();
    
    echo "\n🎉 Manager successfully deleted!\n";
    echo "Now you can create a new manager through the admin panel.\n";
    
} catch (\Exception $e) {
    DB::rollBack();
    echo "\n❌ Error: " . $e->getMessage() . "\n";
    exit(1);
}



