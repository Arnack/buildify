# MainCustomer - Главный экран заказчика

Премиум главный экран для роли **Заказчика** с современным дизайном, анимациями и локализацией.

## 📁 Структура

```
MainCustomer/
├── MainCustomer.js          # Главный компонент экрана
├── index.js                 # Экспорт компонента
├── README.md               # Документация
├── components/             # UI компоненты
│   ├── WelcomeHeader.js    # Шапка с приветствием
│   ├── HeroSection.js      # Блок с преимуществами
│   ├── PrimaryCTA.js       # Главная кнопка "Создать заказ"
│   ├── AIDesignBanner.js   # Баннер AI дизайна
│   ├── CategoriesGrid.js   # Сетка категорий
│   ├── CategoryCard.js     # Карточка категории
│   ├── VerificationBottomSheet.js  # Bottom sheet о верификации
│   ├── FadeInView.js       # Компонент анимации
│   └── ErrorMessage.js     # Сообщение об ошибке
└── hooks/
    └── useMainScreenCustomer.js  # Кастомный хук с логикой
```

## 🎨 Компоненты

### 1. **WelcomeHeader**
Приветственная шапка с аватаром и уведомлениями.

**Props:**
- `userData` - данные пользователя
- `notificationsCount` - количество непрочитанных уведомлений
- `onNotificationsPress` - обработчик нажатия на уведомления
- `onAvatarPress` - обработчик нажатия на аватар

**Особенности:**
- RTL поддержка через `marginEnd`
- Локализация приветствия
- Badge для счетчика уведомлений

---

### 2. **HeroSection**
Премиум блок с синим градиентом и тремя преимуществами платформы.

**Props:**
- `onVerificationPress` - (не используется, статичный блок)
- `onAIDesignPress` - (не используется, статичный блок)
- `onQuickSearchPress` - (не используется, статичный блок)

**Особенности:**
- Статичные информационные плашки
- Иконки с разными цветами
- Полная локализация

**Информация:**
- ✅ Проверенные мастера (зеленая иконка)
- ✨ AI-дизайн интерьера (золотая иконка)
- ⚡ Мгновенный подбор (белая иконка)

---

### 3. **PrimaryCTA**
Главная кнопка действия с зеленым градиентом.

**Props:**
- `onPress` - обработчик нажатия

**Особенности:**
- Зеленый градиент (#10B981 → #059669)
- Тень с зеленым оттенком
- Локализованный текст

---

### 4. **AIDesignBanner**
Баннер для AI генерации дизайна с изображением карточки.

**Props:**
- `onPress` - обработчик нажатия

**Особенности:**
- FastImage для оптимизации
- Обработка ошибок загрузки с placeholder
- Золотой акцентный цвет (#F59E0B)
- Адаптивный размер (393x200)

**Структура:**
- Изображение сверху
- Текстовый блок снизу на белом фоне
- Кнопка "Try Now"

---

### 5. **CategoriesGrid**
Сетка из 12 категорий услуг.

**Props:**
- `onCategoryPress` - обработчик нажатия на категорию
- `onViewAllPress` - обработчик "Все категории"

**Категории:**
1. Ремонт и строительство
2. Услуги мастера
3. Кондиционирование
4. Покраска и отделка
5. Электрика
6. Сантехника
7. Клининг
8. Мебель на заказ
9. Дизайн интерьера
10. Ландшафтный дизайн
11. Крыша и фасад
12. Строительство зданий

**Особенности:**
- Адаптивная ширина (3 колонки)
- Фиксированная высота (110px)
- Все карточки одинакового размера

---

### 6. **CategoryCard**
Карточка категории с иконкой и названием.

**Props:**
- `category` - объект категории {id, icon, name}
- `onPress` - обработчик нажатия

**Особенности:**
- Фиксированный размер для унификации
- Центрирование контента
- Поддержка многострочного текста (до 2 строк)

---

### 7. **VerificationBottomSheet**
Модальное окно с информацией о верификации исполнителей.

**Props:**
- `visible` - видимость окна
- `onClose` - обработчик закрытия

**Информация:**
- 📄 License Verification
- 🛡️ Background Check
- ⭐ Quality Guarantee
- 👥 Insurance Coverage

**Особенности:**
- Плавная анимация (slide + fade)
- Скроллируемый контент
- Цветные иконки для каждого шага

---

### 8. **FadeInView**
Обертка для плавного появления блоков.

**Props:**
- `children` - дочерние элементы
- `delay` - задержка анимации (ms)
- `duration` - длительность (ms, default: 400)
- `style` - дополнительные стили

**Особенности:**
- Fade-in + translateY анимация
- Cascade эффект через delay
- useNativeDriver для производительности

---

### 9. **ErrorMessage**
Экран ошибки с кнопкой повтора.

**Props:**
- `message` - текст ошибки
- `onRetry` - обработчик повтора

**Особенности:**
- Центрированный дизайн
- Иконка ошибки
- Кнопка с иконкой refresh

---

## 🔧 Hooks

### useMainScreenCustomer
Кастомный хук для управления состоянием главного экрана.

**Возвращает:**
```javascript
{
  loading: boolean,          // Идет загрузка
  refreshing: boolean,       // Идет обновление
  error: string | null,      // Ошибка загрузки
  userData: object,          // Данные пользователя
  notificationsCount: number,// Счетчик уведомлений
  handleRefresh: function,   // Pull-to-refresh
  fetchData: function,       // Загрузка данных
  retry: function           // Повтор при ошибке
}
```

**Особенности:**
- Автоматическая загрузка при фокусе экрана
- Retry логика через `retryApiCall`
- Обработка ошибок с состоянием
- Аналитика событий

---

## 🌍 Локализация

Поддерживаются языки:
- 🇬🇧 English (`en-US`)
- 🇸🇦 Arabic (`ar-SA`) с RTL

**Ключи локализации:**
```javascript
// Приветствие
home_greeting
home_greeting_default

// Hero Section
home_hero_title
home_hero_subtitle
home_hero_verified_title
home_hero_verified_desc
home_hero_ai_title
home_hero_ai_desc
home_hero_search_title
home_hero_search_desc

// CTA & Banner
home_cta_create_order
home_ai_banner_title
home_ai_banner_desc
home_ai_banner_cta

// Категории
home_categories_title
home_categories_view_all
category_repair_construction
category_handyman
// ... остальные категории

// Bottom Sheet
home_category_sheet_desc
home_category_sheet_create
home_category_sheet_view_workers
home_category_sheet_close
```

---

## 🎨 Дизайн

### Цветовая схема
- **Primary**: `#3B82F6` (синий)
- **Success**: `#10B981` (зеленый)
- **Warning**: `#F59E0B` (золотой)
- **Error**: `#EF4444` (красный)
- **Background**: `#F9FAFB` (светло-серый)
- **Text Primary**: `#111827`
- **Text Secondary**: `#6B7280`

### Градиенты
- **Hero**: `#3B82F6` → `#2563EB`
- **CTA**: `#10B981` → `#059669`

### Скругления
- Основные блоки: `16-20px`
- Кнопки: `12-16px`
- Карточки категорий: `12px`

### Тени
```javascript
shadowColor: '#000',
shadowOffset: {width: 0, height: 2-4},
shadowOpacity: 0.05-0.15,
shadowRadius: 2-12,
elevation: 1-5
```

---

## 📊 Аналитика

**События:**
- `main_customer_screen_view` - просмотр экрана
- `main_notification_click` - клик по уведомлениям
- `main_avatar_click` - клик по аватару
- `main_verification_info_open` - открытие инфо о верификации
- `main_ai_design_click` - клик на AI дизайн
- `main_quick_search_click` - быстрый поиск
- `main_create_order_click` - создание заказа
- `main_category_click` - клик по категории
- `main_view_all_categories` - просмотр всех категорий
- `main_screen_refresh` - обновление экрана

**Расположение:** `/utils/analytics.js`

---

## ♿ Доступность

- **RTL**: Полная поддержка для арабского
- **VoiceOver/TalkBack**: Готово (используется компонент Text)
- **Контраст**: WCAG AA compliant
- **Размеры касания**: Минимум 44x44 (iOS) / 48x48 (Android)

---

## 🚀 Производительность

### Оптимизации
1. **FastImage** для кэширования изображений
2. **useNativeDriver** для анимаций
3. **useCallback** для мемоизации функций
4. **useMemo** (можно добавить для категорий)
5. **Pull-to-refresh** для обновления данных

### Lazy Loading
- Изображения загружаются с приоритетом
- Компоненты рендерятся с задержкой (FadeInView)

---

## 🐛 Обработка ошибок

1. **Сетевые ошибки**: ErrorMessage с retry
2. **Ошибки изображений**: Placeholder
3. **Пустое состояние**: Graceful fallback
4. **Pull-to-refresh**: Восстановление после ошибки

---

## 📱 Навигация

**Доступные переходы:**
- `Notifications` - уведомления
- `ProfileScreen` - профиль
- `CreateOrder` - создание заказа
- `DesignGeneration` - AI дизайн
- `SearchOrder` - поиск исполнителей

---

## ✅ Чеклист готовности

- [x] Базовая реализация
- [x] Локализация EN + AR
- [x] RTL поддержка
- [x] Анимации
- [x] Аналитика
- [x] Обработка ошибок
- [x] Оптимизация изображений
- [x] Bottom sheets
- [x] Единая цветовая схема
- [x] Адаптивность

---

## 🔮 Будущие улучшения

1. Персонализация на основе истории
2. Skeleton loaders
3. Кастомные SVG иконки вместо Ionicons
4. Haptic Feedback
5. Deep links в категории
6. A/B тестирование баннеров
7. Динамическое содержимое Hero Section

---

## 📝 Примечания

- Компонент оптимизирован для производительности
- Все стили inline для простоты
- Использует существующую дизайн-систему
- Готов к масштабированию

---

**Версия:** 1.0.0  
**Дата:** Ноябрь 2025  
**Статус:** ✅ Production Ready

