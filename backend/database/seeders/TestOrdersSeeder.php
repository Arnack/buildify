<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class TestOrdersSeeder extends Seeder
{
    public function run()
    {
        $now = Carbon::now();
        
        $orders = [
            [
                'title' => 'Ремонт квартиры 50м²',
                'description' => 'Требуется косметический ремонт двухкомнатной квартиры. Включает покраску стен, замену обоев, ремонт потолков.',
                'max_amount' => 200000,
                'work_direction' => 5, // repair_and_construction
                'work_type' => 33,
                'city' => 'Dubai',
                'address' => 'Downtown Dubai, Business Bay',
                'status' => 0,
                'author_id' => 1,
                'work_date' => $now->copy()->addDays(30)->toDateString(),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'title' => 'Установка кондиционера в офисе',
                'description' => 'Необходима установка сплит-системы в офисном помещении 30м². Требуется монтаж внутреннего и внешнего блоков.',
                'max_amount' => 5000,
                'work_direction' => 7, // air_conditioning
                'work_type' => 46,
                'city' => 'Dubai',
                'address' => 'Dubai Marina',
                'status' => 0,
                'author_id' => 1,
                'work_date' => $now->copy()->addDays(7)->toDateString(),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'title' => 'Электромонтаж в новостройке',
                'description' => 'Полный электромонтаж в квартире 120м². Прокладка кабелей, установка розеток, выключателей, щитка.',
                'max_amount' => 120000,
                'work_direction' => 9, // electrical
                'work_type' => 61,
                'city' => 'Dubai',
                'address' => 'Jumeirah Village Circle',
                'status' => 0,
                'author_id' => 1,
                'work_date' => $now->copy()->addDays(21)->toDateString(),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'title' => 'Уборка после ремонта',
                'description' => 'Генеральная уборка квартиры 80м² после ремонтных работ. Мытье окон, полов, уборка строительного мусора.',
                'max_amount' => 3000,
                'work_direction' => 11, // cleaning
                'work_type' => 71,
                'city' => 'Dubai',
                'address' => 'Al Barsha',
                'status' => 0,
                'author_id' => 1,
                'work_date' => $now->copy()->addDays(3)->toDateString(),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'title' => 'Дизайн интерьера гостиной',
                'description' => 'Разработка дизайн-проекта гостиной 35м². 3D визуализация, подбор материалов и мебели, чертежи.',
                'max_amount' => 80000,
                'work_direction' => 13, // interior_design
                'work_type' => 82,
                'city' => 'Dubai',
                'address' => 'Palm Jumeirah',
                'status' => 0,
                'author_id' => 1,
                'work_date' => $now->copy()->addDays(14)->toDateString(),
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('orders')->insert($orders);
        
        $this->command->info('✅ 5 тестовых заказов успешно созданы!');
    }
}
