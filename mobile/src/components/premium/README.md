# Premium дизайн-система

Базовые компоненты для всего приложения. Универсальные, переиспользуемые элементы в едином премиум-стиле.

> 💡 **Краткий справочник:** См. [COMPONENTS_LIST.md](./COMPONENTS_LIST.md) для быстрого доступа ко всем компонентам

---

## 🎯 Философия дизайна

### Ключевые принципы:
- **Плавные анимации** - появление карточек с эффектом fade + slide
- **Градиенты** - для статусов и акцентов
- **Мягкие тени** - глубина без перегрузки
- **Контрастные разделители** - четкая структура
- **Компактная типографика** - максимум информации без перегрузки

### Цветовая палитра:
- **Фон карточек:** `#FFFFFF`
- **Фон приложения:** `#F9FAFB`
- **Фон подвала:** `#FAFBFC`
- **Границы:** `rgba(0, 0, 0, 0.05)` - `#E5E7EB`
- **Текст основной:** `#111827`
- **Текст вторичный:** `#6B7280`
- **Текст третичный:** `#9CA3AF`

---

## 📦 Базовые компоненты

### 1. PremiumCard
Базовая карточка с анимацией и стилизацией

**Props:**
- `children` (node) - дочерние элементы
- `onPress` (function) - обработчик нажатия (опционально)
- `index` (number) - индекс для анимации (по умолчанию 0)
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<PremiumCard onPress={() => console.log('pressed')} index={0}>
  <Text>Content</Text>
</PremiumCard>
```

---

### 2. CardHeader
Шапка карточки с левым и правым контентом

**Props:**
- `leftContent` (node) - контент слева (обычно StatusBadge)
- `rightContent` (node) - контент справа
- `dateText` (string) - текст даты (если rightContent не передан)
- `dateIcon` (string) - иконка даты (по умолчанию 'calendar-outline')

**Использование:**
```jsx
<CardHeader
  leftContent={<StatusBadge text="Active" gradient={['#10B981', '#059669']} />}
  dateText="06/11/2025"
/>
```

---

### 3. CardTitle
Заголовок карточки с градиентным фоном

**Props:**
- `title` (string) - заголовок
- `numberOfLines` (number) - макс. строк (по умолчанию 1)
- `gradient` (array) - массив цветов (по умолчанию `['#F3F4F6', '#FFFFFF']`)

**Использование:**
```jsx
<CardTitle title="Repair and Construction" numberOfLines={2} />
```

---

### 4. CardContent
Контентная часть карточки

**Props:**
- `children` (node) - дочерние элементы
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<CardContent>
  <Text>Any content here</Text>
</CardContent>
```

---

### 5. CardFooter
Подвал карточки с левым контентом и кнопкой

**Props:**
- `leftContent` (node) - контент слева
- `rightContent` (node) - контент справа
- `buttonText` (string) - текст кнопки (если rightContent не передан)
- `onButtonPress` (function) - обработчик кнопки
- `buttonIcon` (string) - иконка кнопки (по умолчанию 'arrow-forward')

**Использование:**
```jsx
<CardFooter
  leftContent={<PriceDisplay label="Budget" value="5,000 AED" />}
  buttonText="View details"
  onButtonPress={() => navigate('Details')}
/>
```

---

## 🏷️ Бейджи и индикаторы

### 6. StatusBadge
Бейдж статуса с градиентом и иконкой

**Props:**
- `text` (string) - текст статуса
- `gradient` (array) - массив цветов (по умолчанию `['#6B7280', '#4B5563']`)
- `icon` (string) - иконка Ionicons (по умолчанию 'help-circle')
- `iconSize` (number) - размер иконки (по умолчанию 10)

**Использование:**
```jsx
<StatusBadge
  text="In Progress"
  gradient={['#3B82F6', '#2563EB']}
  icon="construct"
/>
```

**Стандартные градиенты:**
- Поиск: `['#6B7280', '#4B5563']`
- Выбор: `['#6366F1', '#4F46E5']`
- В работе: `['#3B82F6', '#2563EB']`
- Завершено: `['#10B981', '#059669']`
- Отменено: `['#EF4444', '#DC2626']`

---

### 7. InfoBadge
Информационный бейдж (категории, теги)

**Props:**
- `text` (string) - текст
- `icon` (string) - иконка Ionicons
- `iconColor` (string) - цвет иконки (по умолчанию '#3B82F6')
- `backgroundColor` (string) - цвет фона (по умолчанию '#EFF6FF')
- `textColor` (string) - цвет текста (по умолчанию '#3B82F6')
- `borderColor` (string) - цвет границы
- `numberOfLines` (number) - макс. строк (по умолчанию 1)

**Использование:**
```jsx
<InfoBadge
  text="Repair and Construction"
  icon="hammer-outline"
  iconColor="#3B82F6"
  textColor="#3B82F6"
/>
```

---

### 8. CounterBadge
Бейдж со счётчиком (отклики, уведомления)

**Props:**
- `count` (number) - количество (по умолчанию 0)
- `icon` (string) - иконка (по умолчанию 'notifications')
- `active` (boolean) - активное состояние (красный)
- `activeColor` (string) - цвет активного (по умолчанию '#EF4444')
- `inactiveColor` (string) - цвет неактивного (по умолчанию '#6B7280')

**Использование:**
```jsx
<CounterBadge count={5} icon="people" active={true} />
```

---

## ℹ️ Информационные элементы

### 9. MetaItem
Элемент мета-информации (адрес, дата)

**Props:**
- `icon` (string) - иконка Ionicons
- `text` (string) - текст
- `iconColor` (string) - цвет иконки (по умолчанию '#6B7280')
- `textColor` (string) - цвет текста (по умолчанию '#9CA3AF')
- `iconSize` (number) - размер иконки (по умолчанию 12)
- `numberOfLines` (number) - макс. строк (по умолчанию 1)

**Использование:**
```jsx
<View style={{flexDirection: 'row', gap: 12}}>
  <MetaItem icon="location" text="Dubai Marina" />
  <MetaItem icon="calendar" text="15/11/2025" />
</View>
```

---

### 10. PriceDisplay
Отображение цены/бюджета

**Props:**
- `label` (string) - подпись (например "Budget")
- `value` (string) - значение (отформатированная цена)
- `labelColor` (string) - цвет подписи (по умолчанию '#9CA3AF')
- `valueColor` (string) - цвет значения (по умолчанию '#111827')

**Использование:**
```jsx
<PriceDisplay label="Budget" value="5,000 AED" />
```

---

## 📸 Медиа компоненты

### 11. ImageCarousel
Универсальная карусель изображений с точками навигации

**Props:**
- `images` (array) - массив изображений
- `getImageUrl` (function) - функция получения URL изображения
- `onImagePress` (function) - обработчик нажатия на изображение
- `title` (string) - заголовок карусели
- `showTitle` (boolean) - показывать заголовок (по умолчанию true)
- `height` (number) - высота изображений (по умолчанию 200)
- `paddingLeft` (number) - отступ слева (по умолчанию 4)
- `paddingRight` (number) - отступ справа (по умолчанию 16)
- `gap` (number) - расстояние между изображениями (по умолчанию 12)

**Использование:**
```jsx
<ImageCarousel
  images={imageFiles}
  getImageUrl={(item) => item.url}
  onImagePress={(images, index) => openViewer(images, index)}
  title="Photos"
  height={200}
/>
```

---

### 12. ImageViewerModal
Модальное окно для полноэкранного просмотра изображений с перелистыванием

**Props:**
- `visible` (boolean) - показывать модальное окно
- `images` (array) - массив изображений
- `initialIndex` (number) - начальный индекс (по умолчанию 0)
- `getImageUrl` (function) - функция получения URL изображения
- `onClose` (function) - обработчик закрытия

**Использование:**
```jsx
<ImageViewerModal
  visible={isVisible}
  images={imageFiles}
  initialIndex={selectedIndex}
  getImageUrl={(item) => item.url}
  onClose={() => setIsVisible(false)}
/>
```

**Особенности:**
- Полноэкранный режим с черным фоном
- Свайп между изображениями
- Счетчик изображений (например "2 / 5")
- Кнопка закрытия
- Автоматическое скрытие StatusBar

---

## 🎴 Специфичные компоненты

### 13. OrderCard
Полная карточка заказа, собранная из базовых компонентов

**Props:**
- `order` (object) - объект заказа
- `onPress` (function) - обработчик нажатия
- `index` (number) - индекс для анимации

**Использование:**
```jsx
<OrderCard
  order={orderData}
  onPress={() => navigation.navigate('OrderDetails', {id: orderData.id})}
  index={0}
/>
```

---

### 14. ResponseCard
Карточка отклика обычного исполнителя на заказ

**Props:**
- `executor` (object) - объект исполнителя
- `response` (object) - объект отклика
- `onPress` (function) - переход в профиль исполнителя
- `onSendContacts` (function) - отправка контактов
- `onReject` (function) - отклонение отклика
- `onSelectPerformer` (function) - выбор исполнителя
- `getAvatarUrl` (function) - получение URL аватара
- `t` (function) - функция переводов
- `index` (number) - индекс для анимации

**Использование:**
```jsx
<ResponseCard
  executor={executorData}
  response={responseData}
  onPress={() => navigateToProfile()}
  onSendContacts={() => sendContacts()}
  onReject={() => rejectResponse()}
  onSelectPerformer={() => selectPerformer()}
  getAvatarUrl={getAvatarUrl}
  t={t}
  index={0}
/>
```

**Особенности:**
- Отображает информацию об исполнителе
- Рейтинг и количество заказов
- Статусы отклика (pending, awaiting, accepted)
- Кнопки действий в зависимости от статуса

---

### 15. MediatorResponseCard
Карточка VIP отклика медиатора (выделяется золотым цветом)

**Props:**
- `executor` (object) - объект медиатора
- `response` (object) - объект отклика
- `onPress` (function) - переход в профиль медиатора
- `onSendContacts` (function) - отправка контактов
- `onReject` (function) - отклонение отклика
- `onSelectPerformer` (function) - выбор медиатора
- `getAvatarUrl` (function) - получение URL аватара
- `t` (function) - функция переводов
- `index` (number) - индекс для анимации

**Использование:**
```jsx
<MediatorResponseCard
  executor={mediatorData}
  response={responseData}
  onPress={() => navigateToProfile()}
  onSendContacts={() => sendContacts()}
  onReject={() => rejectResponse()}
  onSelectPerformer={() => selectPerformer()}
  getAvatarUrl={getAvatarUrl}
  t={t}
  index={0}
/>
```

**Особенности:**
- **Золотой дизайн** - бейдж "VIP Support from Buildlify"
- Золотая рамка вокруг аватара
- Специальный блок с информацией о комиссиях
- Выделенные кнопки с золотым градиентом
- Иконки и стили подчеркивают премиум статус

**Цвета:**
- Градиент: `['#FBBF24', '#F59E0B', '#D97706']`
- Фон: `#FFFBEB`
- Граница: `#F59E0B`
- Текст: `#92400E`, `#78350F`

---

### 16. ExecutorProfileCard
Карточка шапки профиля исполнителя (аватар + рейтинг)

**Props:**
- `executor` (object) - объект исполнителя
- `rating` (number) - рейтинг
- `reviewsCount` (number) - количество отзывов
- `onPressRating` (function) - переход к отзывам
- `getAvatarUrl` (function) - получение URL аватара
- `t` (function) - функция переводов

**Использование:**
```jsx
<ExecutorProfileCard
  executor={executorData}
  rating={4.8}
  reviewsCount={24}
  onPressRating={() => navigate('Reviews')}
  getAvatarUrl={getAvatarUrl}
  t={t}
/>
```

---

### 17. ContactInfoCard
Карточка контактной информации с двумя состояниями

**Props:**
- `contactsAvailable` (boolean) - доступны ли контакты
- `phone` (string) - телефон
- `email` (string) - email
- `onCall` (function) - обработчик звонка
- `onMessage` (function) - обработчик сообщения
- `onReport` (function) - обработчик жалобы
- `t` (function) - функция переводов

**Использование:**
```jsx
<ContactInfoCard
  contactsAvailable={true}
  phone="+971501234567"
  email="executor@example.com"
  onCall={() => handleCall()}
  onMessage={() => handleMessage()}
  onReport={() => handleReport()}
  t={t}
/>
```

**Состояния:**
- **Контакты доступны:** показывает телефон, email, кнопки Call/Message
- **Контакты недоступны:** показывает предупреждение с замком

---

### 18. MenuCard
Карточка меню (Portfolio, Rating and reviews и т.д.)

**Props:**
- `items` (array) - массив пунктов меню
  - `title` (string) - название пункта
  - `onPress` (function) - обработчик нажатия

**Использование:**
```jsx
<MenuCard
  items={[
    {title: 'Portfolio', onPress: () => navigate('Portfolio')},
    {title: 'Rating and reviews', onPress: () => navigate('Reviews')}
  ]}
/>
```

---

## 🎨 Примеры композиции

### Пример 1: Простая карточка
```jsx
<PremiumCard onPress={handlePress}>
  <CardHeader
    leftContent={<StatusBadge text="Active" gradient={['#10B981', '#059669']} />}
    dateText="06/11/2025"
  />
  <CardTitle title="Sample Card" />
  <CardContent>
    <Text>Content here</Text>
  </CardContent>
</PremiumCard>
```

### Пример 2: Карточка с ценой
```jsx
<PremiumCard>
  <CardTitle title="Product Name" />
  <CardContent>
    <InfoBadge text="Category" icon="cube" />
    <MetaItem icon="location" text="Dubai" />
  </CardContent>
  <CardFooter
    leftContent={<PriceDisplay label="Price" value="1,000 AED" />}
    buttonText="Buy Now"
    onButtonPress={handleBuy}
  />
</PremiumCard>
```

### Пример 3: Карточка с счётчиками
```jsx
<PremiumCard>
  <CardHeader
    leftContent={<StatusBadge text="Pending" />}
    dateText="Today"
  />
  <CardTitle title="Task Name" />
  <CardContent>
    <View style={{flexDirection: 'row', gap: 8}}>
      <CounterBadge count={5} icon="chatbubbles" active={true} />
      <CounterBadge count={12} icon="people" />
    </View>
  </CardContent>
</PremiumCard>
```

### Пример 4: Карточка с каруселью изображений
```jsx
const [viewerVisible, setViewerVisible] = useState(false);
const [viewerIndex, setViewerIndex] = useState(0);

<PremiumCard>
  <CardTitle title="Order Details" />
  <ImageCarousel
    images={orderImages}
    getImageUrl={(img) => img.url}
    onImagePress={(images, index) => {
      setViewerIndex(index);
      setViewerVisible(true);
    }}
    title="Photos"
    height={200}
  />
  <CardContent>
    <Text>Additional info</Text>
  </CardContent>
</PremiumCard>

<ImageViewerModal
  visible={viewerVisible}
  images={orderImages}
  initialIndex={viewerIndex}
  getImageUrl={(img) => img.url}
  onClose={() => setViewerVisible(false)}
/>
```

### Пример 5: Список откликов (обычные и VIP)
```jsx
{responses.map((response, index) => {
  const executor = response.executor || response.user || {};
  const userType = executor.type || 0; // 0 = executor, 2 = mediator
  
  // Используем MediatorResponseCard для медиаторов
  const CardComponent = userType === 2 ? MediatorResponseCard : ResponseCard;
  
  return (
    <CardComponent
      key={response.id}
      executor={executor}
      response={response}
      index={index}
      onPress={() => navigateToProfile(executor.id)}
      onSendContacts={() => sendContacts(response.id)}
      onReject={() => rejectResponse(response.id)}
      onSelectPerformer={() => selectPerformer(response.id)}
      getAvatarUrl={getAvatarUrl}
      t={t}
    />
  );
})}
```

---

## 🛠️ Технические детали

### Анимация:
- **Fade:** 0 → 1 opacity
- **Slide:** 30px → 0 translateY
- **Scale:** 0.95 → 1
- **Duration:** 600ms
- **Easing:** cubic out
- **Delay:** index * 100ms

### Размеры:
- **borderRadius:** 12px
- **padding (horizontal):** 14px
- **padding (vertical):** 10-12px
- **gap:** 10px (внутри контента)
- **marginBottom:** 12px (между карточками)

### Тени:
```js
shadowColor: '#000',
shadowOffset: { width: 0, height: 4 },
shadowOpacity: 0.08,
shadowRadius: 12,
elevation: 6,
```

---

### 19. Avatar
Универсальный компонент аватара с placeholder

**Props:**
- `source` (object) - источник изображения `{uri: '...'}`
- `size` (number) - размер аватара (default: 56)
- `iconName` (string) - имя иконки для placeholder (default: 'person')
- `iconColor` (string) - цвет иконки (default: '#9CA3AF')
- `backgroundColor` (string) - цвет фона (default: '#E5E7EB')
- `borderRadius` (number) - радиус скругления (default: size/2)
- `borderWidth` (number) - ширина границы (default: 0)
- `borderColor` (string) - цвет границы (default: 'transparent')
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<Avatar
  source={{uri: getAvatarUrl(user.avatar)}}
  size={60}
  iconName="person"
/>
```

---

### 20. RatingDisplay
Компонент отображения рейтинга со звездой и отзывами

**Props:**
- `rating` (number) - рейтинг (default: 0)
- `reviewsCount` (number) - количество отзывов (default: 0)
- `size` (string) - размер: 'small' | 'medium' | 'large' (default: 'medium')
- `showReviews` (boolean) - показывать количество отзывов (default: true)
- `onPress` (function) - обработчик клика (опционально)
- `t` (function) - функция переводов
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<RatingDisplay
  rating={4.5}
  reviewsCount={120}
  size="medium"
  onPress={() => navigation.navigate('Reviews')}
  t={t}
/>
```

---

### 21. ActionButton
Универсальная кнопка действия с градиентом

**Props:**
- `title` (string) - текст кнопки
- `icon` (string) - имя иконки Ionicons (опционально)
- `onPress` (function) - обработчик клика
- `variant` (string) - вариант стиля: 'primary' | 'success' | 'danger' | 'warning' | 'secondary' (default: 'primary')
- `size` (string) - размер: 'small' | 'medium' | 'large' (default: 'medium')
- `fullWidth` (boolean) - растянуть на всю ширину (default: false)
- `disabled` (boolean) - отключить кнопку (default: false)
- `loading` (boolean) - состояние загрузки (default: false)
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<ActionButton
  title="Отправить контакты"
  icon="mail"
  onPress={() => sendContacts()}
  variant="primary"
  size="medium"
  fullWidth
/>

<ActionButton
  title="Выбрать исполнителя"
  icon="checkmark-circle"
  variant="success"
  onPress={() => selectExecutor()}
/>
```

---

### 22. StatusAlert
Цветной блок-алерт для отображения статусов

**Props:**
- `type` (string) - тип: 'success' | 'info' | 'warning' | 'error' (default: 'info')
- `icon` (string) - имя иконки (опционально, есть дефолтные)
- `message` (string) - текст сообщения
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<StatusAlert
  type="success"
  icon="checkmark-circle"
  message="Контакты отправлены"
/>

<StatusAlert
  type="info"
  message="Ожидание контактов от исполнителя"
/>

<StatusAlert
  type="warning"
  message="Заказ скоро будет отменен"
/>
```

---

### 23. ExecutorInfo
Компонент с полной информацией об исполнителе (аватар + имя + рейтинг + заказы)

**Props:**
- `executor` (object) - объект исполнителя
- `onPress` (function) - обработчик клика (опционально)
- `showChevron` (boolean) - показывать шеврон (default: true)
- `showOrders` (boolean) - показывать количество заказов (default: true)
- `avatarSize` (number) - размер аватара (default: 56)
- `getAvatarUrl` (function) - функция получения URL аватара
- `t` (function) - функция переводов
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<ExecutorInfo
  executor={executorData}
  onPress={() => navigation.navigate('WorkerProfile', {executorId: executorData.id})}
  showChevron
  showOrders
  getAvatarUrl={getAvatarUrl}
  t={t}
/>
```

---

### 24. SectionDivider
Разделитель секций

**Props:**
- `height` (number) - высота линии (default: 1)
- `color` (string) - цвет линии (default: '#F3F4F6')
- `marginVertical` (number) - вертикальные отступы (default: 0)
- `marginHorizontal` (number) - горизонтальные отступы (default: 0)
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<SectionDivider />
<SectionDivider height={2} color="#E5E7EB" marginVertical={12} />
```

---

### 25. EmptyState
Компонент пустого состояния (Empty State)

**Props:**
- `icon` (string) - имя иконки (default: 'alert-circle-outline')
- `iconColor` (string) - цвет иконки (default: '#D1D5DB')
- `iconSize` (number) - размер иконки (default: 48)
- `title` (string) - заголовок (опционально)
- `message` (string) - текст сообщения (опционально)
- `actionText` (string) - текст кнопки (опционально)
- `actionIcon` (string) - иконка кнопки (опционально)
- `onActionPress` (function) - обработчик кнопки (опционально)
- `style` (object) - дополнительные стили

**Использование:**
```jsx
<EmptyState
  icon="people-outline"
  title="Нет откликов"
  message="Пока никто не откликнулся на этот заказ"
  actionText="Обновить"
  actionIcon="refresh"
  onActionPress={() => refresh()}
/>
```

---

### 26. AccountProfileCard
Премиум карточка профиля для экрана Account (верхняя статическая карточка)

**Props:**
- `t` (function) - функция переводов

**Использование:**
```jsx
<TouchableOpacity onPress={() => navigateToScreen('PersonalData')} activeOpacity={0.9}>
  <AccountProfileCard t={t} />
</TouchableOpacity>
```

**Особенности:**
- Использует премиум синий градиент `['#60A5FA', '#3B82F6', '#2563EB']`
- Статический текст "Personal data" вместо динамических данных пользователя
- Серый placeholder с логотипом приложения (`home-icon.png`) с opacity 0.7
- Шеврон справа для указания на возможность перехода
- Тени с синим оттенком для premium эффекта

---

## 📝 Рекомендации по использованию

1. **Используйте базовые компоненты** вместо создания новых карточек
2. **Комбинируйте элементы** для создания нужной композиции
3. **Сохраняйте единый стиль** через всё приложение
4. **Анимация** - передавайте правильный `index` для последовательности
5. **Цвета** - используйте стандартную палитру

---

## 🚀 Следующие шаги

1. ✅ Базовые компоненты созданы (PremiumCard, CardHeader, CardTitle, CardContent, CardFooter)
2. ✅ Бейджи и индикаторы (StatusBadge, InfoBadge, CounterBadge)
3. ✅ Информационные элементы (MetaItem, PriceDisplay, RatingDisplay, ExecutorInfo)
4. ✅ UI элементы (Avatar, ActionButton, StatusAlert, SectionDivider, EmptyState, AccountProfileCard)
5. ✅ Медиа компоненты (ImageCarousel, ImageViewerModal)
6. ✅ OrderCard создан как пример
7. ✅ ResponseCard и MediatorResponseCard (с золотым VIP дизайном)
8. ✅ Профиль исполнителя (ExecutorProfileCard, ContactInfoCard, MenuCard)
9. ✅ Экран деталей заказа (Order.js) использует премиум систему
10. ✅ Страница откликов переработана под премиум систему
11. ✅ WorkerProfile.js переработан под премиум систему
12. ✅ Универсальные компоненты извлечены из откликов и профиля
13. ✅ Экран Account (FAQ, Language, AboutApp) переработан под премиум
14. ✅ PersonalData экран переработан под премиум
15. ✅ Referrals экран переработан под премиум
16. 🔄 Создать ReviewCard (для отзывов)
17. ⏳ Рефакторить оставшиеся экраны под новую систему

