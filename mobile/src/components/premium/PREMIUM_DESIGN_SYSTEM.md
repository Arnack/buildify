# Premium дизайн-система

## 📍 Расположение

Все компоненты Premium дизайн-системы находятся в:
```
mobile/src/components/premium/
```

## 🎯 Цель

Создание единого, современного, премиального дизайна для всего приложения на основе стиля карточек заказов.

## 📦 Компоненты

### Базовые (конструктор карточек):
1. **PremiumCard** - базовая карточка с анимацией
2. **CardHeader** - шапка карточки
3. **CardTitle** - заголовок с градиентом
4. **CardContent** - контентная часть
5. **CardFooter** - подвал с действиями

### Элементы (строительные блоки):
6. **StatusBadge** - бейдж статуса с градиентом
7. **InfoBadge** - информационный бейдж
8. **CounterBadge** - бейдж со счётчиком
9. **MetaItem** - элемент мета-информации
10. **PriceDisplay** - отображение цены

### Готовые карточки:
11. **OrderCard** - карточка заказа (пример использования)

## 🎨 Ключевые особенности

### 1. Анимации
- Fade (opacity: 0 → 1)
- Slide (translateY: 30 → 0)
- Scale (0.95 → 1)
- Duration: 600ms
- Задержка: index * 100ms

### 2. Цвета
```js
// Фоны
background: '#FFFFFF'           // Карточки
appBackground: '#F9FAFB'        // Приложение
footerBackground: '#FAFBFC'     // Подвал

// Текст
textPrimary: '#111827'          // Основной
textSecondary: '#6B7280'        // Вторичный
textTertiary: '#9CA3AF'         // Третичный

// Границы
borderLight: 'rgba(0, 0, 0, 0.05)'
borderMedium: '#E5E7EB'
```

### 3. Градиенты
```js
// Статусы
search: ['#6B7280', '#4B5563']
selecting: ['#6366F1', '#4F46E5']
inWork: ['#3B82F6', '#2563EB']
completed: ['#10B981', '#059669']
cancelled: ['#EF4444', '#DC2626']

// Элементы
title: ['#F3F4F6', '#FFFFFF']
```

### 4. Размеры
```js
borderRadius: 12
paddingHorizontal: 14
paddingVertical: 10-12
gap: 10
marginBottom: 12
```

### 5. Тени
```js
shadowColor: '#000'
shadowOffset: { width: 0, height: 4 }
shadowOpacity: 0.08
shadowRadius: 12
elevation: 6
```

## 🔧 Использование

### Простая карточка
```jsx
import { PremiumCard, CardTitle, CardContent } from '../components/premium';

<PremiumCard onPress={handlePress} index={0}>
  <CardTitle title="Title" />
  <CardContent>
    <Text>Content</Text>
  </CardContent>
</PremiumCard>
```

### Полная карточка
```jsx
import {
  PremiumCard,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  StatusBadge,
  InfoBadge,
  MetaItem,
  PriceDisplay,
} from '../components/premium';

<PremiumCard onPress={handlePress} index={0}>
  <CardHeader
    leftContent={
      <StatusBadge
        text="Active"
        gradient={['#10B981', '#059669']}
        icon="checkmark-circle"
      />
    }
    dateText="06/11/2025"
  />
  
  <CardTitle title="Card Title" />
  
  <CardContent>
    <InfoBadge text="Category" icon="cube" />
    <MetaItem icon="location" text="Dubai Marina" />
  </CardContent>
  
  <CardFooter
    leftContent={<PriceDisplay label="Price" value="5,000 AED" />}
    buttonText="View details"
    onButtonPress={handleAction}
  />
</PremiumCard>
```

### Использование готовой карточки заказа
```jsx
import { OrderCard } from '../components/premium';

<OrderCard
  order={orderData}
  onPress={() => navigation.navigate('OrderDetails')}
  index={0}
/>
```

## 📋 План внедрения

### Этап 1: Заказы ✅
- [x] OrderCard создан
- [x] Базовые компоненты созданы
- [ ] Рефакторить OrdersList.js
- [ ] Рефакторить Order.js (детали)

### Этап 2: Отклики и исполнители
- [ ] Создать ExecutorCard
- [ ] Создать ResponseCard
- [ ] Рефакторить экраны откликов
- [ ] Рефакторить профили исполнителей

### Этап 3: Отзывы
- [ ] Создать ReviewCard
- [ ] Рефакторить экраны отзывов

### Этап 4: Остальные экраны
- [ ] Профиль пользователя
- [ ] Настройки
- [ ] Уведомления
- [ ] Чаты

## 🎓 Рекомендации

### DO ✅
- Используйте базовые компоненты для построения новых карточек
- Комбинируйте элементы для создания уникальных композиций
- Сохраняйте единую цветовую палитру
- Передавайте правильный `index` для анимации
- Используйте готовые градиенты для статусов

### DON'T ❌
- Не создавайте новые карточки с нуля
- Не используйте другие цвета без необходимости
- Не забывайте про анимации
- Не нарушайте размеры и отступы
- Не создавайте свои бейджи, используйте готовые

## 📚 Документация

Полная документация: `/mobile/src/components/premium/README.md`

## 🔄 Миграция

### Старые компоненты → Premium

**Было:**
```jsx
<View style={styles.card}>
  <Text style={styles.title}>Title</Text>
  <Text style={styles.content}>Content</Text>
</View>
```

**Стало:**
```jsx
<PremiumCard>
  <CardTitle title="Title" />
  <CardContent>
    <Text>Content</Text>
  </CardContent>
</PremiumCard>
```

### MyOrderCard_Premium → OrderCard

**Было:**
```jsx
import MyOrderCardPremium from '../components/MyOrderCard_Premium';

<MyOrderCardPremium order={order} onPress={handlePress} index={0} />
```

**Стало:**
```jsx
import { OrderCard } from '../components/premium';

<OrderCard order={order} onPress={handlePress} index={0} />
```

## 🚀 Преимущества

1. **Единообразие** - весь UI в едином стиле
2. **Переиспользуемость** - собирайте карточки как конструктор
3. **Производительность** - оптимизированные анимации
4. **Поддержка** - проще вносить изменения в одном месте
5. **Масштабируемость** - легко добавлять новые типы карточек

---

**Дата создания:** 06.11.2025  
**Версия:** 1.0  
**Статус:** В разработке

