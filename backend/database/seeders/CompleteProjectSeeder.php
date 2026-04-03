<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\WorkDirection;
use App\Models\WorkType;
use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use App\Enums\Users\Type;
use App\Enums\Users\Status;

class CompleteProjectSeeder extends Seeder
{
    /**
     * Полный сидер проекта Buildlify
     * - Тарифы для всех направлений (4 тарифа на направление)
     * - Тестовый заказчик с 10 заказами по "Repair and Construction"
     */
    public function run(): void
    {
        $this->command->info('╔════════════════════════════════════════════════════════════╗');
        $this->command->info('║       BUILDLIFY - COMPLETE PROJECT SEEDER                  ║');
        $this->command->info('╚════════════════════════════════════════════════════════════╝');
        $this->command->info('');

        // ============================================================
        // 1. СОЗДАНИЕ ТАРИФОВ (4 тарифа для каждого направления)
        // ============================================================
        $this->command->info('💳 СОЗДАНИЕ ТАРИФОВ...');
        $this->command->info('────────────────────────────────────────────────────────────');
        
        // Проверка: если тарифы уже есть, пропускаем
        $existingTariffs = DB::table('tariffs')->count();
        if ($existingTariffs > 0) {
            $this->command->info("  ⚠️  Тарифы уже существуют ({$existingTariffs}), пропускаем создание");
            $this->command->info('');
        } else {
            $directions = WorkDirection::orderBy('sort_order')->get();
            $tariffsCreated = 0;

            foreach ($directions as $direction) {
            $directionNameEn = $direction->name['en'] ?? 'Unknown';
            
            // Тариф 1: Starter
            DB::table('tariffs')->insert([
                'name' => "Starter",
                'work_direction_id' => $direction->id,
                'duration_days' => 7,
                'max_leads' => 3,
                'max_response_slots' => 5,
                'price' => 25.00,
                'is_active' => true,
                'is_test' => false,
                'stripe_product_id' => null,
                'stripe_price_id' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $tariffsCreated++;

            // Тариф 2: Professional
            DB::table('tariffs')->insert([
                'name' => "Professional",
                'work_direction_id' => $direction->id,
                'duration_days' => 30,
                'max_leads' => 15,
                'max_response_slots' => 20,
                'price' => 99.00,
                'is_active' => true,
                'is_test' => false,
                'stripe_product_id' => null,
                'stripe_price_id' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $tariffsCreated++;

            // Тариф 3: Premium
            DB::table('tariffs')->insert([
                'name' => "Premium",
                'work_direction_id' => $direction->id,
                'duration_days' => 90,
                'max_leads' => 50,
                'max_response_slots' => 100,
                'price' => 249.00,
                'is_active' => true,
                'is_test' => false,
                'stripe_product_id' => null,
                'stripe_price_id' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $tariffsCreated++;

            // Тариф 4: Test (одинаковый для всех направлений)
            DB::table('tariffs')->insert([
                'name' => "Test Tariff",
                'work_direction_id' => $direction->id,
                'duration_days' => 365,
                'max_leads' => 50,
                'max_response_slots' => 50,
                'price' => 0.00,
                'is_active' => true,
                'is_test' => true,
                'stripe_product_id' => null,
                'stripe_price_id' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $tariffsCreated++;

                $this->command->info("  ✅ {$directionNameEn}: 4 тарифа создано");
            }

            $this->command->info("\n✨ Создано тарифов: {$tariffsCreated} (4 x 12 направлений)\n");
        }

        // ============================================================
        // 2. СОЗДАНИЕ ТЕСТОВОГО ЗАКАЗЧИКА
        // ============================================================
        $this->command->info('👤 СОЗДАНИЕ ТЕСТОВОГО ЗАКАЗЧИКА...');
        $this->command->info('────────────────────────────────────────────────────────────');

        $testCustomer = User::firstOrCreate(
            ['email' => 'customer@test.com'],
            [
                'name' => 'Test Customer',
                'password' => Hash::make('password123'),
                'phone' => '+971501234567',
                'type' => Type::Customer->value,
                'status' => Status::Active->value,
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        $this->command->info("  ✅ Заказчик создан: {$testCustomer->name} ({$testCustomer->email})");
        $this->command->info("  📧 Email: customer@test.com");
        $this->command->info("  🔑 Password: password123\n");

        // ============================================================
        // 3. СОЗДАНИЕ 10 ЗАКАЗОВ ПО "REPAIR AND CONSTRUCTION"
        // ============================================================
        $this->command->info('📋 СОЗДАНИЕ ТЕСТОВЫХ ЗАКАЗОВ...');
        $this->command->info('────────────────────────────────────────────────────────────');

        // Проверка: если заказы уже есть у тестового заказчика, пропускаем
        $existingOrders = DB::table('orders')->where('author_id', $testCustomer->id)->count();
        if ($existingOrders >= 10) {
            $this->command->info("  ⚠️  Заказы уже существуют ({$existingOrders}), пропускаем создание");
            $this->command->info('');
            goto statistics;
        }

        $repairDirection = WorkDirection::where('key', 'repair_and_construction')->first();
        
        if (!$repairDirection) {
            $this->command->error('  ❌ Направление "Repair and Construction" не найдено!');
            return;
        }

        $workTypes = WorkType::where('work_direction_id', $repairDirection->id)->get();
        
        if ($workTypes->isEmpty()) {
            $this->command->error('  ❌ Типы работ для "Repair and Construction" не найдены!');
            return;
        }

        $orderTitles = [
            'Full apartment renovation',
            'Bathroom complete remodel',
            'Kitchen renovation project',
            'Living room wall construction',
            'Bedroom floor installation',
            'Office partition demolition',
            'Villa complete renovation',
            'Master bathroom upgrade',
            'Guest room renovation',
            'Balcony floor replacement',
        ];

        $descriptions = [
            'Need professional renovation services for my property. Looking for experienced contractors.',
            'Complete remodeling required. High-quality work expected with attention to detail.',
            'Seeking reliable contractors for a renovation project. Budget flexible for quality work.',
            'Professional construction work needed. Must have experience with similar projects.',
            'Looking for skilled workers to complete this renovation project on time.',
            'Need expert contractors with proper licenses and insurance.',
            'Complete renovation project requiring professional team.',
            'High-end renovation work. Only experienced contractors please.',
            'Urgent renovation needed. Can start immediately.',
            'Quality renovation work required for residential property.',
        ];

        $ordersCreated = 0;

        for ($i = 0; $i < 10; $i++) {
            $workType = $workTypes->random();
            $createdAt = now()->subDays(rand(0, 30));
            
            DB::table('orders')->insert([
                'author_id' => $testCustomer->id,
                'work_direction' => $repairDirection->id,
                'work_type' => $workType->id,
                'title' => $orderTitles[$i],
                'description' => $descriptions[$i],
                'max_amount' => rand(1000, 50000),
                'city' => 'Dubai',
                'address' => 'Dubai, UAE',
                'latitude' => 25.2048 + (rand(-100, 100) / 1000),
                'longitude' => 55.2708 + (rand(-100, 100) / 1000),
                'status' => 0, // 0 = new
                'housing_type' => null,
                'ceiling_height' => null,
                'total_area' => null,
                'date_type' => 'single',
                'work_date' => now()->addDays(rand(7, 30)),
                'executor_id' => null,
                'mediator_id' => null,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            $ordersCreated++;
            
            $orderNum = $i + 1;
            $this->command->info("  ✅ Заказ #{$orderNum}: {$orderTitles[$i]}");
        }

        $this->command->info("\n✨ Создано заказов: {$ordersCreated}\n");

        statistics:
        // ============================================================
        // ИТОГОВАЯ СТАТИСТИКА
        // ============================================================
        $this->command->info('╔════════════════════════════════════════════════════════════╗');
        $this->command->info('║                  ИТОГОВАЯ СТАТИСТИКА                       ║');
        $this->command->info('╚════════════════════════════════════════════════════════════╝');
        $this->command->info('');
        $this->command->info("  📂 Направлений работы: " . WorkDirection::count());
        $this->command->info("  📋 Типов работ: " . WorkType::count());
        $this->command->info("  💳 Тарифов: " . DB::table('tariffs')->count());
        $this->command->info("  👥 Пользователей: " . User::count());
        $this->command->info("  📝 Заказов: " . Order::count());
        $this->command->info('');
        $this->command->info('✅ Сидинг завершен успешно!');
        $this->command->info('');
        $this->command->info('🔐 ТЕСТОВЫЕ УЧЕТНЫЕ ДАННЫЕ:');
        $this->command->info('   Email: customer@test.com');
        $this->command->info('   Password: password123');
        $this->command->info('');
    }
}

