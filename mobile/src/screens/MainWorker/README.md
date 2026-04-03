# MainWorker - Главный экран исполнителя

Редизайн главного экрана для исполнителя в соответствии с ТЗ от 10 ноября 2025.

## Структура

```
MainWorker/
├── components/              # UI компоненты
│   ├── WelcomeHeader.js           # Шапка с приветствием
│   ├── VerificationAlert.js       # Предупреждение о верификации
│   ├── HeroSectionWorker.js       # Блок с преимуществами
│   ├── SubscriptionStatusWorker.js # Подписка с лимитами
│   ├── QuickStats.js              # Статистика 2x2
│   ├── PrimaryCTAWorker.js        # Главная кнопка
│   ├── MyResponsesPreview.js      # Список откликов
│   ├── ActiveOrdersPreview.js     # Активные заказы
│   └── QuickActionsWorker.js      # Быстрые действия
├── hooks/
│   └── useWorkerMainScreen.js  # Логика экрана
├── index.js                    # Экспорты
└── README.md                   # Документация
```

## Компоненты

### 1. WelcomeHeader
Шапка с приветствием, аватаром, кнопками уведомлений и портфолио.

**Props:**
- `userData` - данные пользователя (из Redux: `state.auth.userData`)
- `notificationsCount` - количество непрочитанных уведомлений
- `portfolioCount` - количество работ в портфолио
- `onNotificationsPress` - переход к уведомлениям
- `onPortfolioPress` - переход к портфолио
- `onAvatarPress` - переход в профиль

**Аватар:**
- Синхронизирован с PersonalData через Redux
- Используется `getAvatarUrl()` helper для преобразования путей
- Fallback: цветной круг с инициалами (5 цветов по `user.id % 5`)
- Размер: 48×48pt
- Debug логи для отслеживания проблем загрузки

### 2. VerificationAlert
Условный блок - показывается только если пользователь не верифицирован.

**Props:**
- `licenseStatus` - статус лицензии (null/pending/rejected)
- `onPress` - переход к верификации

**Статусы:**
- `null` - не загружена
- `pending` - на проверке
- `rejected` - отклонена

### 3.5. GettingStartedSteps **[НОВЫЙ]**
Блок онбординга с 4 шагами для новых исполнителей.

**Props:**
- `completedSteps` - объект со статусами шагов
- `onStepPress` - callback при нажатии на шаг

**Когда показывается:**
- Показывается если хотя бы один шаг не завершен
- Скрывается автоматически когда все 4 шага выполнены

**completedSteps structure:**
```javascript
{
  profile: boolean,      // Заполнены данные компании
  license: boolean,      // Загружена и верифицирована лицензия
  portfolio: boolean,    // Есть работы в портфолио
  subscription: boolean  // Есть активная подписка
}
```

**Особенности:**
- Каждый шаг имеет уникальный цвет и иконку
- Шаг 2 имеет желтый disclaimer о необходимости лицензии
- Прогресс бар показывает X/4
- Зеленая галочка для завершенных шагов
- Стрелка справа (серая/зеленая)

### 3. HeroSectionWorker
Главный блок с логотипом Buildlify и тремя преимуществами платформы.

**Props:** Нет (карточки не кликабельные)

**Особенности:**
- Фирменный синий цвет градиента (`#3B82F6` → `#2563EB`)
- Логотип Buildlify наверху блока
- Увеличенный padding для лучшей читаемости
- Вторая карточка с многострочным описанием
- Карточки статичные (не кликабельные)

### 4. SubscriptionStatusWorker
Статус подписки с прогресс-барами лимитов.

**Props:**
- `subscription` - объект подписки
- `onPress` - переход к управлению подпиской

### 5. QuickStats
Сетка 2x2 со статистикой работы.

**Props:**
- `stats` - объект {responses, activeOrders, profileViews, rating}
- `onResponsesPress` - клик на отклики
- `onActiveOrdersPress` - клик на активные
- `onViewsPress` - клик на просмотры
- `onRatingPress` - клик на рейтинг

### 6. PrimaryCTAWorker
Главная кнопка "Найти заказы" с блокировкой.

**Props:**
- `isVerified` - статус верификации
- `onPress` - переход к поиску (если верифицирован)
- `onBlockedPress` - клик на заблокированную кнопку

### 7. MyResponsesPreview
Список откликов исполнителя (топ-5).

**Props:**
- `responses` - массив откликов
- `onResponsePress` - клик на отклик
- `onViewAllPress` - смотреть все
- `onFindOrdersPress` - найти заказы (empty state)

### 8. ActiveOrdersPreview
Заказы в работе (топ-3).

**Props:**
- `orders` - массив активных заказов
- `onOrderPress` - клик на заказ
- `onViewAllPress` - смотреть все
- `onAddPhotoPress` - добавить фото отчета

### 9. QuickActionsWorker
Две карточки: Кошелек и Портфолио.

**Props:**
- `wallet` - объект кошелька
- `portfolioCount` - количество работ
- `onWalletPress` - переход к кошельку
- `onPortfolioPress` - переход к портфолио

## Hook useWorkerMainScreen

Управляет загрузкой данных и состоянием экрана.

**Возвращает:**
```javascript
{
  loading,              // загрузка
  refreshing,           // pull-to-refresh
  error,                // ошибка
  userData,             // данные пользователя
  subscription,         // подписка
  wallet,               // кошелек
  responses,            // отклики
  activeOrders,         // активные заказы
  stats,                // статистика
  portfolioCount,       // количество работ
  notificationsCount,   // уведомления
  isVerified,           // верифицирован ли
  licenseStatus,        // статус лицензии
  handleRefresh,        // обработчик refresh
  fetchData,            // загрузка данных
  refreshNotificationsCount, // обновить уведомления
}
```

## Локализация

Все тексты вынесены в `i18n`:
- `en.json` - английский
- `ar.json` - арабский

Ключи начинаются с `worker_*`

## Анимации

- Fade-in при загрузке блоков
- Cascade animation для карточек
- Pulse для критичных статусов
- Count-up для чисел статистики
- Scale при нажатии

## Skeleton Loader

`WorkerMainScreenSkeleton` - показывается при первой загрузке.

## Изменения от старой версии

1. ✅ Добавлен Hero Section с преимуществами
2. ✅ Блок верификации стал более заметным
3. ✅ Добавлена статистика 2x2
4. ✅ Подписка показывает лимиты с прогресс-барами
5. ✅ Отклики показываются отдельным блоком
6. ✅ Активные заказы с прогрессом
7. ✅ Премиум дизайн с анимациями
8. ✅ Полная локализация EN/AR

## TODO

- [ ] Bottom sheets для Hero карточек
- [ ] Экран "Мои отклики" (MyResponsesList)
- [ ] Экран "Активные заказы" (ActiveOrdersList)
- [ ] ImagePicker для фото отчетов
- [ ] API endpoints для статистики
- [ ] Обработка просмотров профиля

## Бэкап

Старая версия сохранена в `MainWorker_Old.js`

