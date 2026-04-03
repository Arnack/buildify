<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\WorkDirection;
use App\Models\WorkType;
use Illuminate\Support\Facades\DB;

class RealWorkDirectionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * Реальные категории и подкатегории работ для UAE рынка
     */
    public function run(): void
    {
        $this->command->info('🗑️  Удаление старых тестовых направлений...');
        
        // Удаляем старые тестовые данные
        DB::table('work_types')->delete();
        DB::table('work_directions')->delete();
        
        $this->command->info('📋 Создание новых направлений работ...');

        $directions = [
            [
                'key' => 'repair_and_construction',
                'name' => [
                    'en' => 'Repair and Construction',
                    'ru' => 'Ремонт и строительство',
                    'ar' => 'الإصلاح والبناء'
                ],
                'description' => 'All types of repair and construction work',
                'icon' => 'construct-outline', // Ionicons
                'color' => '#FF6B35',
                'order' => 1,
                'types' => [
                    ['en' => 'Full/Partial Renovation', 'ru' => 'Полная/частичная реновация', 'ar' => 'تجديد كامل/جزئي'],
                    ['en' => 'Bathroom Repair', 'ru' => 'Ремонт ванной комнаты', 'ar' => 'إصلاح الحمام'],
                    ['en' => 'Wall/Partition Construction', 'ru' => 'Возведение стен/перегородок', 'ar' => 'بناء الجدران/الفواصل'],
                    ['en' => 'Structure Demolition', 'ru' => 'Демонтаж конструкций', 'ar' => 'هدم المنشآت'],
                    ['en' => 'Floor Installation', 'ru' => 'Монтаж перекрытий', 'ar' => 'تركيب الأرضيات'],
                    ['en' => 'Stairs Installation/Removal', 'ru' => 'Монтаж/демонтаж лестниц', 'ar' => 'تركيب/إزالة السلالم'],
                ]
            ],
            [
                'key' => 'handyman_services',
                'name' => [
                    'en' => 'Handyman Services',
                    'ru' => 'Мужчина на час',
                    'ar' => 'خدمات الصيانة المنزلية'
                ],
                'description' => 'Professional handyman services for home repairs',
                'icon' => 'hammer-outline',
                'color' => '#4ECDC4',
                'order' => 2,
                'types' => [
                    ['en' => 'Drilling and Hanging', 'ru' => 'Сверлить и вешать', 'ar' => 'الحفر والتعليق'],
                    ['en' => 'Curtains/Rods', 'ru' => 'Шторы/карнизы', 'ar' => 'الستائر/القضبان'],
                    ['en' => 'TV Installation/Removal', 'ru' => 'TV установка/демонтаж', 'ar' => 'تركيب/إزالة التلفزيون'],
                    ['en' => 'Furniture Assembly', 'ru' => 'Сборка мебели', 'ar' => 'تجميع الأثاث'],
                    ['en' => 'Appliance Repair', 'ru' => 'Ремонт бытовой техники', 'ar' => 'إصلاح الأجهزة المنزلية'],
                    ['en' => 'Minor Home Repairs', 'ru' => 'Мелкий бытовой ремонт', 'ar' => 'إصلاحات منزلية صغيرة'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'air_conditioning',
                'name' => [
                    'en' => 'Air Conditioning',
                    'ru' => 'Кондиционеры',
                    'ar' => 'تكييف الهواء'
                ],
                'description' => 'AC installation, repair and maintenance',
                'icon' => 'snow-outline',
                'color' => '#45B7D1',
                'order' => 3,
                'types' => [
                    ['en' => 'Modern System Installation', 'ru' => 'Установка современных систем', 'ar' => 'تركيب أنظمة حديثة'],
                    ['en' => 'Repair and Maintenance', 'ru' => 'Ремонт и обслуживание', 'ar' => 'الإصلاح والصيانة'],
                    ['en' => 'System Cleaning', 'ru' => 'Чистка системы', 'ar' => 'تنظيف النظام'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'painting_and_finishing',
                'name' => [
                    'en' => 'Painting and Finishing',
                    'ru' => 'Покрасочные и отделочные работы',
                    'ar' => 'الدهان والتشطيبات'
                ],
                'description' => 'Painting, plastering and finishing works',
                'icon' => 'color-palette-outline',
                'color' => '#F7931E',
                'order' => 4,
                'types' => [
                    ['en' => 'Plastering/Stucco', 'ru' => 'Шпаклевка/штукатурка', 'ar' => 'المعجون/الجبس'],
                    ['en' => 'Wall Painting', 'ru' => 'Покраска стен', 'ar' => 'طلاء الجدران'],
                    ['en' => 'Wallpaper', 'ru' => 'Обои', 'ar' => 'ورق الحائط'],
                    ['en' => 'Decorative Plaster', 'ru' => 'Декоративная штукатурка', 'ar' => 'الجبس الزخرفي'],
                    ['en' => 'Tiling', 'ru' => 'Плитка', 'ar' => 'البلاط'],
                    ['en' => 'Stretch Ceiling', 'ru' => 'Натяжной потолок', 'ar' => 'سقف مشدود'],
                    ['en' => 'Flooring Replacement', 'ru' => 'Замена напольного покрытия', 'ar' => 'استبدال الأرضيات'],
                    ['en' => 'Tile Installation', 'ru' => 'Укладка плитки', 'ar' => 'تركيب البلاط'],
                    ['en' => 'Parquet Installation', 'ru' => 'Укладка паркета и иных напольных покрытий', 'ar' => 'تركيب الباركيه'],
                    ['en' => 'Door Installation/Repair', 'ru' => 'Установка/ремонт двери', 'ar' => 'تركيب/إصلاح الباب'],
                    ['en' => 'Lock & Handle Replacement', 'ru' => 'Замена замков и дверных ручек', 'ar' => 'استبدال الأقفال والمقابض'],
                ]
            ],
            [
                'key' => 'electrical',
                'name' => [
                    'en' => 'Electrical',
                    'ru' => 'Электрика',
                    'ar' => 'الكهرباء'
                ],
                'description' => 'Electrical installation and repair services',
                'icon' => 'flash-outline',
                'color' => '#FFC107',
                'order' => 5,
                'types' => [
                    ['en' => 'Electrical Projects & Smart Home', 'ru' => 'Реализация проектов электрификации помещений, установка системы «умный дом»', 'ar' => 'مشاريع كهربائية ومنزل ذكي'],
                    ['en' => 'Lighting Installation/Removal', 'ru' => 'Монтаж/демонтаж освещения (люстры, светильники)', 'ar' => 'تركيب/إزالة الإضاءة'],
                    ['en' => 'Outlet/Switch Relocation', 'ru' => 'Перенос розеток/выключателей', 'ar' => 'نقل المقابس/المفاتيح'],
                    ['en' => 'Wiring Installation/Repair', 'ru' => 'Прокладка/ремонт проводки', 'ar' => 'تمديد/إصلاح الأسلاك'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'plumbing',
                'name' => [
                    'en' => 'Plumbing',
                    'ru' => 'Сантехника',
                    'ar' => 'السباكة'
                ],
                'description' => 'Plumbing installation and repair',
                'icon' => 'water-outline',
                'color' => '#3498DB',
                'order' => 6,
                'types' => [
                    ['en' => 'Leak Repair & Pipe Fixing', 'ru' => 'Оперативное устранение утечек воды, ремонт труб', 'ar' => 'إصلاح التسريبات والأنابيب'],
                    ['en' => 'Plumbing Replacement', 'ru' => 'Замена сантехнического оборудования (смесители, краны, раковины)', 'ar' => 'استبدال السباكة'],
                    ['en' => 'Drain Cleaning', 'ru' => 'Устранение засоров', 'ar' => 'تنظيف المصارف'],
                    ['en' => 'Water Heater Install/Repair', 'ru' => 'Установка/ремонт гейзера', 'ar' => 'تركيب/إصلاح السخان'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'cleaning',
                'name' => [
                    'en' => 'Cleaning',
                    'ru' => 'Клининг',
                    'ar' => 'التنظيف'
                ],
                'description' => 'Professional cleaning services',
                'icon' => 'sparkles-outline',
                'color' => '#9B59B6',
                'order' => 7,
                'types' => [
                    ['en' => 'Regular Cleaning', 'ru' => 'Регулярная уборка', 'ar' => 'التنظيف المنتظم'],
                    ['en' => 'Deep Cleaning', 'ru' => 'Генеральная уборка', 'ar' => 'التنظيف العميق'],
                    ['en' => 'Post-Renovation Cleaning', 'ru' => 'Уборка после ремонта', 'ar' => 'التنظيف بعد التجديد'],
                    ['en' => 'Window Cleaning', 'ru' => 'Мытье окон', 'ar' => 'تنظيف النوافذ'],
                    ['en' => 'Eco Cleaning', 'ru' => 'ЭКО уборка', 'ar' => 'التنظيف البيئي'],
                    ['en' => 'Office Cleaning', 'ru' => 'Уборка офисов', 'ar' => 'تنظيف المكاتب'],
                    ['en' => 'Furniture Dry Cleaning', 'ru' => 'Химчистка мебели', 'ar' => 'التنظيف الجاف للأثاث'],
                ]
            ],
            [
                'key' => 'custom_furniture',
                'name' => [
                    'en' => 'Custom Furniture',
                    'ru' => 'Мебель на заказ',
                    'ar' => 'الأثاث المخصص'
                ],
                'description' => 'Custom furniture design and installation',
                'icon' => 'cube-outline',
                'color' => '#8D6E63',
                'order' => 8,
                'types' => [
                    ['en' => 'Kitchen Design & Installation', 'ru' => 'Проектирование и установка кухонь', 'ar' => 'تصميم وتركيب المطابخ'],
                    ['en' => 'Walk-in Closets', 'ru' => 'Гардеробы', 'ar' => 'غرف الملابس'],
                    ['en' => 'Built-in Wardrobes', 'ru' => 'Встроенные шкафы', 'ar' => 'الخزائن المدمجة'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'interior_design',
                'name' => [
                    'en' => 'Interior Design',
                    'ru' => 'Дизайн интерьера',
                    'ar' => 'التصميم الداخلي'
                ],
                'description' => 'Interior design and architecture services',
                'icon' => 'home-outline',
                'color' => '#E91E63',
                'order' => 9,
                'types' => [
                    ['en' => 'Design Project Preparation', 'ru' => 'Подготовка дизайн проекта', 'ar' => 'إعداد مشروع التصميم'],
                    ['en' => 'Procurement (Designer Furniture)', 'ru' => 'Комплектация (дизайнерская меблировка)', 'ar' => 'الشراء (الأثاث المصمم)'],
                    ['en' => 'Author Supervision', 'ru' => 'Авторский надзор', 'ar' => 'الإشراف المعماري'],
                    ['en' => 'Electrification Project Development', 'ru' => 'Разработка проектов электрификации жилых и коммерческих помещений', 'ar' => 'تطوير مشاريع الكهرباء'],
                    ['en' => 'Pool Project', 'ru' => 'Проект бассейн', 'ar' => 'مشروع المسبح'],
                    ['en' => 'Landscape Design Project', 'ru' => 'Ландшафтный дизайн проект', 'ar' => 'مشروع تصميم المناظر الطبيعية'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'landscape_design',
                'name' => [
                    'en' => 'Landscape Design',
                    'ru' => 'Ландшафтный дизайн',
                    'ar' => 'تنسيق الحدائق'
                ],
                'description' => 'Landscape design and garden maintenance',
                'icon' => 'leaf-outline',
                'color' => '#27AE60',
                'order' => 10,
                'types' => [
                    ['en' => 'Landscape Project Implementation', 'ru' => 'Реализация ландшафтных проектов', 'ar' => 'تنفيذ مشاريع المناظر الطبيعية'],
                    ['en' => 'Landscape Lighting', 'ru' => 'Ландшафтный свет', 'ar' => 'إضاءة المناظر الطبيعية'],
                    ['en' => 'Water Features', 'ru' => 'Water features (фонтаны, водопады)', 'ar' => 'ميزات المياه'],
                    ['en' => 'Outdoor Kitchen & BBQs', 'ru' => 'Outdoor kitchen and BBQs', 'ar' => 'المطبخ الخارجي والشواء'],
                    ['en' => 'Swimming Pool Builder', 'ru' => 'Swimming pool builder', 'ar' => 'بناء حمامات السباحة'],
                    ['en' => 'Garden Irrigation System', 'ru' => 'Garden irrigation system', 'ar' => 'نظام ري الحديقة'],
                    ['en' => 'Natural Grass Installation', 'ru' => 'Natural grass installation', 'ar' => 'تركيب العشب الطبيعي'],
                    ['en' => 'Artificial Grass Installation', 'ru' => 'Artificial grass installation', 'ar' => 'تركيب العشب الصناعي'],
                    ['en' => 'Garden Maintenance', 'ru' => 'Garden Maintenance (обслуживание)', 'ar' => 'صيانة الحديقة'],
                    ['en' => 'Paving Installation', 'ru' => 'Укладка тротуарной плитки', 'ar' => 'تركيب البلاط'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'roofing_and_facade',
                'name' => [
                    'en' => 'Roofing and Facade',
                    'ru' => 'Кровельные и фасадные',
                    'ar' => 'التسقيف والواجهات'
                ],
                'description' => 'Roofing and facade works',
                'icon' => 'business-outline',
                'color' => '#E67E22',
                'order' => 11,
                'types' => [
                    ['en' => 'Roof Repair & Reconstruction', 'ru' => 'Ремонт и реконструкция кровли', 'ar' => 'إصلاح وإعادة بناء السقف'],
                    ['en' => 'Roof Waterproofing', 'ru' => 'Гидроизоляция крыш', 'ar' => 'عزل الأسطح'],
                    ['en' => 'Leak Elimination', 'ru' => 'Устранение протечек', 'ar' => 'إزالة التسريبات'],
                    ['en' => 'Facade Finishing & Painting', 'ru' => 'Отделка и покраска фасада', 'ar' => 'تشطيب وطلاء الواجهة'],
                    ['en' => 'Other', 'ru' => 'Другое', 'ar' => 'أخرى'],
                ]
            ],
            [
                'key' => 'building_construction',
                'name' => [
                    'en' => 'Building Construction',
                    'ru' => 'Строительство зданий',
                    'ar' => 'بناء المباني'
                ],
                'description' => 'Commercial and residential building construction',
                'icon' => 'apps-outline',
                'color' => '#34495E',
                'order' => 12,
                'types' => [
                    ['en' => 'Commercial Building', 'ru' => 'Коммерческое здание', 'ar' => 'مبنى تجاري'],
                    ['en' => 'Industrial Facility', 'ru' => 'Промышленный объект', 'ar' => 'منشأة صناعية'],
                    ['en' => 'Residential House', 'ru' => 'Жилой дом', 'ar' => 'منزل سكني'],
                    ['en' => 'Gazebos/Canopies', 'ru' => 'Беседки/навесы', 'ar' => 'الكشك/المظلات'],
                ]
            ],
        ];

        foreach ($directions as $directionData) {
            $direction = WorkDirection::create([
                'key' => $directionData['key'],
                'name' => $directionData['name'],
                'description' => $directionData['description'],
                'icon' => $directionData['icon'],
                'color' => $directionData['color'],
                'is_active' => true,
                'sort_order' => $directionData['order'],
            ]);

            $this->command->info("  ✅ {$directionData['name']['en']} ({$directionData['icon']})");

            foreach ($directionData['types'] as $index => $typeName) {
                WorkType::create([
                    'work_direction_id' => $direction->id,
                    'name' => $typeName,
                    'is_active' => true,
                    'sort_order' => $index + 1,
                ]);
            }

            $this->command->info("     └─ " . count($directionData['types']) . " типов работ добавлено");
        }

        $this->command->info("\n✨ Готово! Создано:");
        $this->command->info("   📂 Направлений: " . WorkDirection::count());
        $this->command->info("   📋 Типов работ: " . WorkType::count());
    }
}

